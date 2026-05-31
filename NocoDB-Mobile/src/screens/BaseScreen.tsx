import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Base, Table } from '../types';
import { useAppStore } from '../store/useAppStore';
import { SwipeableRow } from '../components/common/SwipeableRow';
import { BottomSheet, SheetRow } from '../components/common/BottomSheet';
import { FAB } from '../components/common/FAB';
import { colors, radius, shadow, spacing, typography } from '../components/common/theme';

const TABLE_ICONS = ['list', 'grid', 'star', 'heart', 'bookmark', 'briefcase', 'calendar', 'camera', 'checkmark-circle', 'clock', 'people', 'cart', 'tag', 'folder'];
const TABLE_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#0EA5E9'];

interface Props {
  base: Base;
  onBack: () => void;
  onTableSelect: (table: Table) => void;
}

export function BaseScreen({ base, onBack, onTableSelect }: Props) {
  const insets = useSafeAreaInsets();
  const { tables, loadTables, createTable, updateTable, deleteTable } = useAppStore();
  const [showNewTable, setShowNewTable] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [newName, setNewName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(TABLE_ICONS[0]);
  const [selectedColor, setSelectedColor] = useState(TABLE_COLORS[0]);
  const [showBaseMenu, setShowBaseMenu] = useState(false);

  useEffect(() => { loadTables(base.id); }, [base.id]);

  const openCreate = () => {
    setEditingTable(null);
    setNewName('');
    setSelectedIcon(TABLE_ICONS[0]);
    setSelectedColor(base.color ?? TABLE_COLORS[0]);
    setShowNewTable(true);
  };

  const openEdit = (table: Table) => {
    setEditingTable(table);
    setNewName(table.name);
    setSelectedIcon(table.icon ?? TABLE_ICONS[0]);
    setSelectedColor(table.color ?? TABLE_COLORS[0]);
    setShowNewTable(true);
  };

  const handleSave = async () => {
    if (!newName.trim()) return;
    if (editingTable) {
      await updateTable(editingTable.id, { name: newName.trim(), icon: selectedIcon, color: selectedColor });
    } else {
      const table = await createTable(base.id, newName.trim(), selectedIcon);
      setShowNewTable(false);
      onTableSelect(table);
      return;
    }
    setShowNewTable(false);
  };

  const handleDelete = (table: Table) => {
    Alert.alert('테이블 삭제', `"${table.name}"을 삭제하면 모든 필드와 레코드가 사라집니다.`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteTable(table.id) },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.baseIcon, { backgroundColor: base.color ?? '#6366F1' }]}>
          <Ionicons name={(base.icon ?? 'briefcase') as any} size={16} color="#fff" />
        </View>
        <Text style={styles.headerTitle} numberOfLines={1}>{base.name}</Text>
        <TouchableOpacity onPress={() => setShowBaseMenu(true)} style={styles.headerBtn}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Tables list */}
      <FlatList
        data={tables}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>테이블 ({tables.length})</Text>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="grid-outline" size={40} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>테이블이 없습니다</Text>
            <Text style={styles.emptyText}>+ 버튼을 눌러 첫 테이블을 만들어보세요</Text>
          </View>
        }
        renderItem={({ item: table }) => (
          <SwipeableRow
            rightActions={[
              { label: '편집', icon: 'pencil', color: colors.info, onPress: () => openEdit(table) },
              { label: '삭제', icon: 'trash', color: colors.danger, onPress: () => handleDelete(table) },
            ]}
            onPress={() => onTableSelect(table)}
          >
            <View style={styles.tableRow}>
              <View style={[styles.tableIcon, { backgroundColor: (table.color ?? '#6366F1') + '20' }]}>
                <Ionicons name={(table.icon ?? 'list') as any} size={20} color={table.color ?? '#6366F1'} />
              </View>
              <Text style={styles.tableName}>{table.name}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </View>
          </SwipeableRow>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {/* FAB */}
      <FAB onPress={openCreate} icon="add" color={base.color ?? colors.primary} />

      {/* New/Edit table sheet */}
      <BottomSheet
        visible={showNewTable}
        onClose={() => setShowNewTable(false)}
        title={editingTable ? '테이블 편집' : '새 테이블'}
        rightAction={{ label: editingTable ? '저장' : '만들기', onPress: handleSave }}
        height="auto"
      >
        <View style={styles.sheetContent}>
          <TextInput
            style={styles.nameInput}
            value={newName}
            onChangeText={setNewName}
            placeholder="테이블 이름..."
            placeholderTextColor={colors.textPlaceholder}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          <Text style={styles.sheetLabel}>아이콘</Text>
          <View style={styles.iconGrid}>
            {TABLE_ICONS.map((icon) => (
              <TouchableOpacity
                key={icon}
                style={[styles.iconOption, selectedIcon === icon && styles.iconOptionActive]}
                onPress={() => setSelectedIcon(icon)}
              >
                <Ionicons name={icon as any} size={20} color={selectedIcon === icon ? colors.primary : colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </BottomSheet>

      {/* Base menu */}
      <BottomSheet visible={showBaseMenu} onClose={() => setShowBaseMenu(false)} title={base.name}>
        <View>
          <SheetRow icon={<Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />} label="베이스 정보" sublabel={`${tables.length}개 테이블`} />
          <SheetRow icon={<Ionicons name="share-outline" size={18} color={colors.textSecondary} />} label="공유" />
          <SheetRow icon={<Ionicons name="download-outline" size={18} color={colors.textSecondary} />} label="내보내기" />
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
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  backBtn: { padding: 4 },
  baseIcon: {
    width: 28, height: 28, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { flex: 1, fontSize: typography.lg, fontWeight: typography.semibold, color: colors.text },
  headerBtn: { padding: 6 },
  list: { paddingHorizontal: spacing.md, paddingBottom: 100, paddingTop: spacing.sm },
  sectionTitle: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingVertical: spacing.sm,
  },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  emptyText: { fontSize: typography.base, color: colors.textSecondary, textAlign: 'center' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.md,
  },
  tableIcon: {
    width: 40, height: 40, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  tableName: { flex: 1, fontSize: typography.base, fontWeight: typography.medium, color: colors.text },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 40 + spacing.md * 2 },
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
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconOption: {
    width: 44, height: 44, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.border,
  },
  iconOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
});
