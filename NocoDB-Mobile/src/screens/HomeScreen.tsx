import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Pressable,
  TextInput, Modal, Alert, StatusBar,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import type { Base } from '../types';
import { colors, spacing, radius, typography, shadow } from '../components/common/theme';

const BASE_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#3B82F6', '#14B8A6'];

interface HomeScreenProps {
  onBaseSelect: (base: Base) => void;
}

export function HomeScreen({ onBaseSelect }: HomeScreenProps) {
  const { bases, loadBases, createBase, deleteBase, isLoading } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedColor, setSelectedColor] = useState(BASE_COLORS[0]);

  useEffect(() => { loadBases(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const base = await createBase(newName.trim(), selectedColor);
    setShowCreate(false);
    setNewName('');
    onBaseSelect(base);
  };

  const handleDelete = (base: Base) => {
    Alert.alert('베이스 삭제', `"${base.name}"을(를) 삭제하시겠습니까?\n모든 데이터가 영구 삭제됩니다.`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteBase(base.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>NocoDB</Text>
          <Text style={styles.appSub}>모바일</Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={() => setShowCreate(true)}>
          <MaterialIcons name="add" size={20} color={colors.surface} />
          <Text style={styles.createBtnText}>새 베이스</Text>
        </TouchableOpacity>
      </View>

      {/* Base List */}
      {bases.length === 0 ? (
        <View style={styles.empty}>
          <MaterialIcons name="table-chart" size={64} color={colors.border} />
          <Text style={styles.emptyTitle}>베이스가 없습니다</Text>
          <Text style={styles.emptySub}>새 베이스를 만들어 데이터를 관리하세요</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowCreate(true)}>
            <Text style={styles.emptyBtnText}>베이스 만들기</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={bases}
          keyExtractor={(b) => b.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: base }) => (
            <Pressable
              style={({ pressed }) => [styles.baseCard, pressed && styles.cardPressed]}
              onPress={() => onBaseSelect(base)}
              onLongPress={() => handleDelete(base)}
            >
              <View style={[styles.baseIcon, { backgroundColor: base.color ?? colors.primary }]}>
                <MaterialIcons name={(base.icon ?? 'database') as any} size={24} color="#fff" />
              </View>
              <View style={styles.baseInfo}>
                <Text style={styles.baseName}>{base.name}</Text>
                {base.description && <Text style={styles.baseSub} numberOfLines={1}>{base.description}</Text>}
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.textDisabled} />
            </Pressable>
          )}
        />
      )}

      {/* Create Modal */}
      <Modal visible={showCreate} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>새 베이스 만들기</Text>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              placeholder="베이스 이름"
              placeholderTextColor={colors.textDisabled}
              autoFocus
              onSubmitEditing={handleCreate}
            />

            <Text style={styles.colorLabel}>색상</Text>
            <View style={styles.colorRow}>
              {BASE_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]}
                  onPress={() => setSelectedColor(c)}
                >
                  {selectedColor === c && <MaterialIcons name="check" size={14} color="#fff" />}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCreate(false)}>
                <Text style={styles.cancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: selectedColor }]}
                onPress={handleCreate}
              >
                <Text style={styles.confirmText}>만들기</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  appName: { fontSize: 24, fontWeight: '800', color: colors.primary },
  appSub: { ...typography.small, color: colors.textSecondary, marginTop: -2 },
  createBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 4 },
  createBtnText: { ...typography.small, fontWeight: '600', color: colors.surface },
  list: { padding: spacing.lg, gap: spacing.md },
  baseCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, ...shadow.md },
  cardPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  baseIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  baseInfo: { flex: 1 },
  baseName: { ...typography.h4 },
  baseSub: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxxl },
  emptyTitle: { ...typography.h2, textAlign: 'center' },
  emptySub: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  emptyBtn: { marginTop: spacing.md, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  emptyBtnText: { ...typography.body, fontWeight: '600', color: colors.surface },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, gap: spacing.lg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { ...typography.h3 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...typography.body, backgroundColor: colors.surfaceVariant },
  colorLabel: { ...typography.small, fontWeight: '600', color: colors.textSecondary },
  colorRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  colorDotSelected: { borderWidth: 3, borderColor: colors.text + '40' },
  modalActions: { flexDirection: 'row', gap: spacing.md },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelText: { ...typography.body, fontWeight: '600', color: colors.textSecondary },
  confirmBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  confirmText: { ...typography.body, fontWeight: '600', color: colors.surface },
});
