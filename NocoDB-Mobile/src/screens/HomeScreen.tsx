import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Base } from '../types';
import { useAppStore } from '../store/useAppStore';
import { SwipeableRow } from '../components/common/SwipeableRow';
import { BottomSheet } from '../components/common/BottomSheet';
import { FAB } from '../components/common/FAB';
import { SearchBar } from '../components/common/SearchBar';
import { colors, radius, shadow, spacing, typography, BASE_COLORS } from '../components/common/theme';

interface Props {
  onBaseSelect: (base: Base) => void;
}

const BASE_ICONS = ['briefcase', 'folder', 'star', 'heart', 'home', 'globe', 'leaf', 'flash', 'diamond', 'rocket', 'cube', 'layers'];

export function HomeScreen({ onBaseSelect }: Props) {
  const insets = useSafeAreaInsets();
  const { bases, loadBases, createBase, updateBase, deleteBase, isLoading } = useAppStore();
  const [search, setSearch] = useState('');
  const [showNewBase, setShowNewBase] = useState(false);
  const [editingBase, setEditingBase] = useState<Base | null>(null);
  const [newName, setNewName] = useState('');
  const [selectedColor, setSelectedColor] = useState(BASE_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(BASE_ICONS[0]);

  useEffect(() => { loadBases(); }, []);

  const filtered = bases.filter((b) => b.name.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => {
    setNewName('');
    setSelectedColor(BASE_COLORS[Math.floor(Math.random() * BASE_COLORS.length)]);
    setSelectedIcon(BASE_ICONS[0]);
    setEditingBase(null);
    setShowNewBase(true);
  };

  const openEdit = (base: Base) => {
    setEditingBase(base);
    setNewName(base.name);
    setSelectedColor(base.color ?? BASE_COLORS[0]);
    setSelectedIcon(base.icon ?? BASE_ICONS[0]);
    setShowNewBase(true);
  };

  const handleSave = async () => {
    if (!newName.trim()) return;
    if (editingBase) {
      await updateBase(editingBase.id, { name: newName.trim(), color: selectedColor, icon: selectedIcon });
    } else {
      const base = await createBase(newName.trim(), selectedColor, selectedIcon);
      setShowNewBase(false);
      onBaseSelect(base);
      return;
    }
    setShowNewBase(false);
  };

  const handleDelete = (base: Base) => {
    Alert.alert('베이스 삭제', `"${base.name}"을 삭제하면 모든 데이터가 사라집니다.`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteBase(base.id) },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoMark}>
            <Ionicons name="grid" size={18} color="#fff" />
          </View>
          <Text style={styles.appName}>NocoDB</Text>
        </View>
        <TouchableOpacity style={styles.headerBtn}>
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchArea}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="베이스 검색..." />
      </View>

      {/* Bases list */}
      <FlatList
        data={filtered}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshing={isLoading}
        onRefresh={loadBases}
        ListHeaderComponent={
          filtered.length > 0 ? (
            <Text style={styles.listHeader}>내 베이스 ({filtered.length})</Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="cube-outline" size={40} color={colors.textSecondary} />
            </View>
            <Text style={styles.emptyTitle}>{search ? '검색 결과 없음' : '베이스가 없습니다'}</Text>
            <Text style={styles.emptyText}>
              {search ? '다른 키워드로 검색해 보세요' : '+ 버튼을 눌러 첫 베이스를 만들어보세요'}
            </Text>
          </View>
        }
        renderItem={({ item: base }) => (
          <SwipeableRow
            rightActions={[
              { label: '편집', icon: 'pencil', color: colors.info, onPress: () => openEdit(base) },
              { label: '삭제', icon: 'trash', color: colors.danger, onPress: () => handleDelete(base) },
            ]}
            onPress={() => onBaseSelect(base)}
          >
            <View style={styles.baseCard}>
              <View style={[styles.baseIcon, { backgroundColor: base.color ?? BASE_COLORS[0] }]}>
                <Ionicons name={(base.icon ?? 'briefcase') as any} size={22} color="#fff" />
              </View>
              <View style={styles.baseInfo}>
                <Text style={styles.baseName}>{base.name}</Text>
                {base.description && <Text style={styles.baseDesc} numberOfLines={1}>{base.description}</Text>}
                <Text style={styles.baseMeta}>{new Date(base.updatedAt || base.createdAt).toLocaleDateString('ko-KR')} 수정</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </View>
          </SwipeableRow>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {/* FAB */}
      <FAB onPress={openCreate} icon="add" color={colors.primary} />

      {/* Create / Edit Sheet */}
      <BottomSheet
        visible={showNewBase}
        onClose={() => setShowNewBase(false)}
        title={editingBase ? '베이스 편집' : '새 베이스'}
        rightAction={{
          label: editingBase ? '저장' : '만들기',
          onPress: handleSave,
          color: newName.trim() ? colors.primary : colors.textSecondary,
        }}
        height="auto"
      >
        <View style={styles.sheetContent}>
          <TextInput
            style={styles.nameInput}
            value={newName}
            onChangeText={setNewName}
            placeholder="베이스 이름..."
            placeholderTextColor={colors.textPlaceholder}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          <Text style={styles.sheetLabel}>색상</Text>
          <View style={styles.colorGrid}>
            {BASE_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]}
                onPress={() => setSelectedColor(c)}
              >
                {selectedColor === c && <Ionicons name="checkmark" size={14} color="#fff" />}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sheetLabel}>아이콘</Text>
          <View style={styles.iconGrid}>
            {BASE_ICONS.map((icon) => (
              <TouchableOpacity
                key={icon}
                style={[styles.iconOption, selectedIcon === icon && { backgroundColor: selectedColor + '30', borderColor: selectedColor }]}
                onPress={() => setSelectedIcon(icon)}
              >
                <Ionicons name={icon as any} size={20} color={selectedIcon === icon ? selectedColor : colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.preview}>
            <View style={[styles.previewIcon, { backgroundColor: selectedColor }]}>
              <Ionicons name={selectedIcon as any} size={28} color="#fff" />
            </View>
            <Text style={styles.previewName}>{newName || '베이스 이름'}</Text>
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMark: {
    width: 32, height: 32, borderRadius: radius.lg,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  appName: { fontSize: typography.xl, fontWeight: typography.bold, color: colors.text },
  headerBtn: { padding: 6 },
  searchArea: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  list: { paddingHorizontal: spacing.md, paddingBottom: 100, paddingTop: spacing.sm },
  listHeader: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingVertical: spacing.sm,
  },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  emptyText: { fontSize: typography.base, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 40 },
  baseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  baseIcon: { width: 48, height: 48, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  baseInfo: { flex: 1, gap: 2 },
  baseName: { fontSize: typography.lg, fontWeight: typography.semibold, color: colors.text },
  baseDesc: { fontSize: typography.sm, color: colors.textSecondary },
  baseMeta: { fontSize: typography.xs, color: colors.textTertiary },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 48 + spacing.md * 2 },
  sheetContent: {
    paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md,
  },
  nameInput: {
    fontSize: typography.xl,
    fontWeight: typography.semibold,
    color: colors.text,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    paddingVertical: 8,
    marginBottom: spacing.sm,
  },
  sheetLabel: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'transparent',
  },
  colorDotSelected: { borderColor: '#fff', transform: [{ scale: 1.15 }], ...shadow.sm },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconOption: {
    width: 44, height: 44, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.border,
  },
  preview: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.background, padding: spacing.md,
    borderRadius: radius.xl, marginTop: spacing.sm,
  },
  previewIcon: { width: 52, height: 52, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  previewName: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text, flex: 1 },
});
