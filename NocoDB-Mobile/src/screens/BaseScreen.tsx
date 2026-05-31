import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Pressable,
  TextInput, Modal, Alert, FlatList,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import type { Base, Table } from '../types';
import { colors, spacing, radius, typography, shadow } from '../components/common/theme';

const TABLE_ICONS = ['table-rows', 'list', 'grid-view', 'view-kanban', 'person', 'shopping-cart', 'star', 'bookmark'];

interface BaseScreenProps {
  base: Base;
  onBack: () => void;
  onTableSelect: (table: Table) => void;
}

export function BaseScreen({ base, onBack, onTableSelect }: BaseScreenProps) {
  const { tables, loadTables, createTable, deleteTable } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => { loadTables(base.id); }, [base.id]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const table = await createTable(base.id, newName.trim());
    setShowCreate(false);
    setNewName('');
    onTableSelect(table);
  };

  const handleDelete = (table: Table) => {
    Alert.alert('테이블 삭제', `"${table.name}" 테이블을 삭제하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteTable(table.id) },
    ]);
  };

  const baseTables = tables.filter((t) => t.baseId === base.id);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: base.color ?? colors.primary }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.baseIconSmall, { backgroundColor: base.color ?? colors.primary }]}>
          <MaterialIcons name={(base.icon ?? 'database') as any} size={16} color="#fff" />
        </View>
        <Text style={styles.headerTitle} numberOfLines={1}>{base.name}</Text>
        <TouchableOpacity onPress={() => setShowCreate(true)} style={styles.addBtn}>
          <MaterialIcons name="add" size={22} color={base.color ?? colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Tables */}
      {baseTables.length === 0 ? (
        <View style={styles.empty}>
          <MaterialIcons name="table-rows" size={56} color={colors.border} />
          <Text style={styles.emptyTitle}>테이블이 없습니다</Text>
          <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: base.color ?? colors.primary }]} onPress={() => setShowCreate(true)}>
            <Text style={styles.emptyBtnText}>테이블 만들기</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={baseTables}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: table }) => (
            <Pressable
              style={({ pressed }) => [styles.tableCard, pressed && styles.cardPressed]}
              onPress={() => onTableSelect(table)}
              onLongPress={() => handleDelete(table)}
            >
              <View style={[styles.tableIcon, { backgroundColor: (table.color ?? base.color ?? colors.primary) + '20' }]}>
                <MaterialIcons name={(table.icon ?? 'table-rows') as any} size={20} color={table.color ?? base.color ?? colors.primary} />
              </View>
              <View style={styles.tableInfo}>
                <Text style={styles.tableName}>{table.name}</Text>
                {table.description && <Text style={styles.tableSub} numberOfLines={1}>{table.description}</Text>}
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
            <Text style={styles.modalTitle}>새 테이블</Text>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              placeholder="테이블 이름"
              placeholderTextColor={colors.textDisabled}
              autoFocus
              onSubmitEditing={handleCreate}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCreate(false)}>
                <Text style={styles.cancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: base.color ?? colors.primary }]} onPress={handleCreate}>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 2, gap: spacing.sm },
  backBtn: { padding: spacing.xs },
  baseIconSmall: { width: 28, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h3, flex: 1 },
  addBtn: { padding: spacing.xs },
  list: { padding: spacing.lg, gap: spacing.md },
  tableCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, ...shadow.sm },
  cardPressed: { opacity: 0.85 },
  tableIcon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tableInfo: { flex: 1 },
  tableName: { ...typography.h4 },
  tableSub: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.textSecondary },
  emptyBtn: { marginTop: spacing.md, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  emptyBtnText: { ...typography.body, fontWeight: '600', color: '#fff' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, gap: spacing.lg },
  modalTitle: { ...typography.h3 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...typography.body },
  modalActions: { flexDirection: 'row', gap: spacing.md },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelText: { ...typography.body, fontWeight: '600', color: colors.textSecondary },
  confirmBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  confirmText: { ...typography.body, fontWeight: '600', color: '#fff' },
});
