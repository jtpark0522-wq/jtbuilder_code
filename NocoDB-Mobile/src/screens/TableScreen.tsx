import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView,
  Alert, TextInput,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import type { Table, Base, View as IView, Field } from '../types';
import { GridView } from '../components/grid/GridView';
import { KanbanView } from '../components/kanban/KanbanView';
import { GalleryView } from '../components/gallery/GalleryView';
import { FormView } from '../components/form/FormView';
import { colors, spacing, radius, typography, shadow } from '../components/common/theme';

const FIELD_TYPES: { type: Field['type']; label: string; icon: string }[] = [
  { type: 'text', label: '텍스트', icon: 'text-fields' },
  { type: 'number', label: '숫자', icon: 'tag' },
  { type: 'date', label: '날짜', icon: 'event' },
  { type: 'checkbox', label: '체크박스', icon: 'check-box' },
  { type: 'select', label: '단일 선택', icon: 'arrow-drop-down-circle' },
  { type: 'multi_select', label: '다중 선택', icon: 'list' },
  { type: 'long_text', label: '긴 텍스트', icon: 'notes' },
  { type: 'url', label: 'URL', icon: 'link' },
  { type: 'email', label: '이메일', icon: 'email' },
  { type: 'phone', label: '전화번호', icon: 'phone' },
  { type: 'currency', label: '통화', icon: 'attach-money' },
  { type: 'rating', label: '평점', icon: 'star' },
];

interface TableScreenProps {
  table: Table;
  base: Base;
  onBack: () => void;
}

export function TableScreen({ table, base, onBack }: TableScreenProps) {
  const { fields, views, records, loadFields, loadViews, loadRecords, createRecord, updateRecord, deleteRecord, createField, createView } = useAppStore();
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [showViewPicker, setShowViewPicker] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<Field['type']>('text');
  const [editingRecord, setEditingRecord] = useState<{ id: string; data: Record<string, unknown> } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formGroupValue, setFormGroupValue] = useState<string | undefined>(undefined);

  const tableFields = fields[table.id] ?? [];
  const tableViews = views[table.id] ?? [];
  const tableRecords = records[table.id] ?? [];

  const activeView = tableViews.find((v) => v.id === activeViewId) ?? tableViews[0];

  useEffect(() => {
    loadFields(table.id);
    loadViews(table.id);
    loadRecords(table.id);
  }, [table.id]);

  useEffect(() => {
    if (tableViews.length > 0 && !activeViewId) {
      const def = tableViews.find((v) => v.isDefault) ?? tableViews[0];
      setActiveViewId(def.id);
    }
  }, [tableViews]);

  const handleAddRecord = useCallback((groupValue?: string) => {
    setFormGroupValue(groupValue);
    setEditingRecord(null);
    setShowForm(true);
  }, []);

  const handleEditRecord = useCallback((record: { id: string; data: Record<string, unknown> }) => {
    setEditingRecord(record);
    setFormGroupValue(undefined);
    setShowForm(true);
  }, []);

  const handleFormSubmit = useCallback(async (data: Record<string, unknown>) => {
    if (editingRecord) {
      await updateRecord(editingRecord.id, table.id, data);
    } else {
      const groupByField = activeView?.meta?.groupByFieldId;
      if (groupByField && formGroupValue) data = { ...data, [groupByField]: formGroupValue };
      await createRecord(table.id, data);
    }
    setShowForm(false);
  }, [editingRecord, table.id, activeView, formGroupValue]);

  const handleAddField = async () => {
    if (!newFieldName.trim()) return;
    await createField(table.id, newFieldName.trim(), newFieldType);
    setShowAddField(false);
    setNewFieldName('');
    setNewFieldType('text');
  };

  const handleAddView = async (type: IView['type']) => {
    const names: Record<string, string> = { grid: '그리드 뷰', kanban: '칸반 뷰', gallery: '갤러리 뷰', form: '폼 뷰' };
    const view = await createView(table.id, names[type], type);
    setActiveViewId(view.id);
    setShowViewPicker(false);
  };

  const renderView = () => {
    if (!activeView) return null;
    switch (activeView.type) {
      case 'grid':
        return (
          <GridView
            fields={tableFields}
            records={tableRecords}
            onRecordPress={handleEditRecord}
            onAddRecord={() => handleAddRecord()}
            onAddField={() => setShowAddField(true)}
            onDeleteRecord={(id) => deleteRecord(id, table.id)}
          />
        );
      case 'kanban': {
        const groupByFieldId = activeView.meta.groupByFieldId ?? tableFields.find((f) => f.type === 'select')?.id ?? '';
        return (
          <KanbanView
            fields={tableFields}
            records={tableRecords}
            groupByFieldId={groupByFieldId}
            onRecordPress={handleEditRecord}
            onAddRecord={handleAddRecord}
          />
        );
      }
      case 'gallery':
        return (
          <GalleryView
            fields={tableFields}
            records={tableRecords}
            onRecordPress={handleEditRecord}
            onAddRecord={() => handleAddRecord()}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <MaterialIcons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.titleArea}>
          <Text style={styles.tableName} numberOfLines={1}>{table.name}</Text>
          <TouchableOpacity style={styles.viewSelector} onPress={() => setShowViewPicker(true)}>
            <ViewTypeIcon type={activeView?.type ?? 'grid'} />
            <Text style={styles.viewName} numberOfLines={1}>{activeView?.name ?? '뷰 선택'}</Text>
            <MaterialIcons name="expand-more" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => setShowAddField(true)} style={styles.iconBtn}>
          <MaterialIcons name="view-column" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* View Content */}
      <View style={styles.content}>{renderView()}</View>

      {/* View Picker Modal */}
      <Modal visible={showViewPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>뷰 선택</Text>
              <TouchableOpacity onPress={() => setShowViewPicker(false)}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {tableViews.map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[styles.viewItem, v.id === activeViewId && styles.viewItemActive]}
                onPress={() => { setActiveViewId(v.id); setShowViewPicker(false); }}
              >
                <ViewTypeIcon type={v.type} active={v.id === activeViewId} />
                <Text style={[styles.viewItemText, v.id === activeViewId && styles.viewItemTextActive]}>{v.name}</Text>
                {v.id === activeViewId && <MaterialIcons name="check" size={18} color={colors.primary} />}
              </TouchableOpacity>
            ))}

            <Text style={styles.sectionLabel}>뷰 추가</Text>
            <View style={styles.viewTypeRow}>
              {(['grid', 'kanban', 'gallery'] as IView['type'][]).map((type) => (
                <TouchableOpacity key={type} style={styles.viewTypeBtn} onPress={() => handleAddView(type)}>
                  <ViewTypeIcon type={type} />
                  <Text style={styles.viewTypeName}>{viewTypeLabel(type)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Field Modal */}
      <Modal visible={showAddField} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>필드 추가</Text>
              <TouchableOpacity onPress={() => setShowAddField(false)}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              value={newFieldName}
              onChangeText={setNewFieldName}
              placeholder="필드 이름"
              placeholderTextColor={colors.textDisabled}
              autoFocus
            />
            <Text style={styles.sectionLabel}>필드 타입</Text>
            <ScrollView style={styles.fieldTypeList} showsVerticalScrollIndicator={false}>
              {FIELD_TYPES.map((ft) => (
                <TouchableOpacity
                  key={ft.type}
                  style={[styles.fieldTypeItem, newFieldType === ft.type && styles.fieldTypeItemActive]}
                  onPress={() => setNewFieldType(ft.type)}
                >
                  <MaterialIcons name={ft.icon as any} size={18} color={newFieldType === ft.type ? colors.primary : colors.textSecondary} />
                  <Text style={[styles.fieldTypeText, newFieldType === ft.type && styles.fieldTypeTextActive]}>{ft.label}</Text>
                  {newFieldType === ft.type && <MaterialIcons name="check" size={16} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.confirmBtn} onPress={handleAddField}>
              <Text style={styles.confirmText}>필드 추가</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Record Form Modal */}
      <Modal visible={showForm} animationType="slide">
        <FormView
          fields={tableFields}
          initialData={editingRecord?.data ?? {}}
          onSubmit={handleFormSubmit}
          onCancel={() => setShowForm(false)}
          isEditing={!!editingRecord}
        />
      </Modal>
    </SafeAreaView>
  );
}

function ViewTypeIcon({ type, active }: { type: IView['type']; active?: boolean }) {
  const iconMap: Record<string, string> = { grid: 'grid-on', kanban: 'view-kanban', gallery: 'grid-view', form: 'dynamic-form' };
  return <MaterialIcons name={iconMap[type] as any} size={18} color={active ? colors.primary : colors.textSecondary} />;
}

function viewTypeLabel(type: IView['type']) {
  return { grid: '그리드', kanban: '칸반', gallery: '갤러리', form: '폼' }[type];
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, gap: spacing.xs },
  iconBtn: { padding: spacing.sm },
  titleArea: { flex: 1, alignItems: 'flex-start' },
  tableName: { ...typography.h4, lineHeight: 18 },
  viewSelector: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  viewName: { ...typography.small, color: colors.textSecondary },
  content: { flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, maxHeight: '75%', gap: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { ...typography.h3 },
  viewItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  viewItemActive: { backgroundColor: colors.primary + '10' },
  viewItemText: { ...typography.body, flex: 1 },
  viewItemTextActive: { color: colors.primary, fontWeight: '600' },
  sectionLabel: { ...typography.small, fontWeight: '600', color: colors.textSecondary, marginTop: spacing.sm },
  viewTypeRow: { flexDirection: 'row', gap: spacing.sm },
  viewTypeBtn: { flex: 1, alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  viewTypeName: { ...typography.caption, color: colors.textSecondary },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...typography.body },
  fieldTypeList: { maxHeight: 240 },
  fieldTypeItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  fieldTypeItemActive: { backgroundColor: colors.primary + '10' },
  fieldTypeText: { ...typography.body, flex: 1 },
  fieldTypeTextActive: { color: colors.primary, fontWeight: '600' },
  confirmBtn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.xs },
  confirmText: { ...typography.body, fontWeight: '600', color: '#fff' },
});
