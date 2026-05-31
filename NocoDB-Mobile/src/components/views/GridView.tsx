import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, FlatList, TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { FieldTypeIcon } from '../common/icons';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { FieldEditorModal } from '../field/FieldEditorModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

const ROW_HEIGHT = { short: 36, medium: 52, tall: 80, extra_tall: 120 };
const COL_MIN = 80;
const COL_DEFAULT = 160;
const ROW_NUM_WIDTH = 42;

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function GridView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { createRecord, deleteRecord, duplicateRecord, createField, updateField, deleteField } = useAppStore();
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);
  const [editingCell, setEditingCell] = useState<{ recordId: string; fieldId: string } | null>(null);
  const [showFieldEditor, setShowFieldEditor] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [fieldMenuFor, setFieldMenuFor] = useState<string | null>(null);

  const rowHeight = ROW_HEIGHT[view.meta.rowHeight ?? 'medium'];
  const visibleFields = fields.filter((f) => !hiddenFields.includes(f.id));

  const handleAddRecord = async () => {
    await createRecord(tableId);
  };

  const handleSaveCell = async (recordId: string, fieldId: string, value: unknown) => {
    const record = records.find((r) => r.id === recordId);
    if (!record) return;
    await useAppStore.getState().updateRecord(recordId, tableId, { ...record.data, [fieldId]: value });
    setEditingCell(null);
  };

  const handleAddField = async (name: string, type: Field['type'], meta: Field['meta']) => {
    await createField(tableId, name, type, meta);
  };

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
        <View>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.rowNumCell} />
            {visibleFields.map((field) => (
              <TouchableOpacity
                key={field.id}
                style={[styles.headerCell, { width: field.width ?? COL_DEFAULT }]}
                onPress={() => setFieldMenuFor(field.id === fieldMenuFor ? null : field.id)}
                activeOpacity={0.7}
              >
                <FieldTypeIcon type={field.type} size={13} />
                <Text style={styles.headerText} numberOfLines={1}>{field.name}</Text>
                <Ionicons name="chevron-down" size={12} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
            {/* Add field button */}
            <TouchableOpacity
              style={styles.addFieldBtn}
              onPress={() => { setEditingField(null); setShowFieldEditor(true); }}
            >
              <Ionicons name="add" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Field menu */}
          {fieldMenuFor && (
            <FieldHeaderMenu
              fieldId={fieldMenuFor}
              fields={visibleFields}
              onEdit={(f) => { setEditingField(f); setShowFieldEditor(true); setFieldMenuFor(null); }}
              onDelete={async (id) => {
                Alert.alert('필드 삭제', '이 필드를 삭제하시겠습니까?', [
                  { text: '취소', style: 'cancel' },
                  { text: '삭제', style: 'destructive', onPress: async () => { await deleteField(id); setFieldMenuFor(null); } },
                ]);
              }}
              onClose={() => setFieldMenuFor(null)}
            />
          )}

          {/* Records */}
          <FlatList
            data={records}
            keyExtractor={(r) => r.id}
            scrollEnabled={false}
            renderItem={({ item: record, index }) => (
              <GridRow
                record={record}
                fields={visibleFields}
                rowIndex={index + 1}
                rowHeight={rowHeight}
                editingCell={editingCell}
                onCellPress={(fieldId) => setEditingCell({ recordId: record.id, fieldId })}
                onCellSave={(fieldId, value) => handleSaveCell(record.id, fieldId, value)}
                onExpand={() => setExpandedRecord(record)}
              />
            )}
            ListFooterComponent={
              <TouchableOpacity style={styles.addRowBtn} onPress={handleAddRecord} activeOpacity={0.7}>
                <View style={styles.rowNumCell}><Ionicons name="add" size={16} color={colors.textSecondary} /></View>
                <Text style={styles.addRowText}>레코드 추가</Text>
              </TouchableOpacity>
            }
          />
        </View>
      </ScrollView>

      {/* Expand modal */}
      <RecordExpandModal
        visible={!!expandedRecord}
        record={expandedRecord}
        fields={fields}
        onClose={() => setExpandedRecord(null)}
        onDelete={expandedRecord ? () => deleteRecord(expandedRecord.id, tableId) : undefined}
        onDuplicate={expandedRecord ? () => duplicateRecord(expandedRecord.id, tableId) : undefined}
      />

      {/* Field editor */}
      <FieldEditorModal
        visible={showFieldEditor}
        field={editingField}
        tableId={tableId}
        onClose={() => setShowFieldEditor(false)}
        onSave={handleAddField}
      />
    </View>
  );
}

// ── Grid Row ──────────────────────────────────────────────────────────────────

function GridRow({
  record, fields, rowIndex, rowHeight, editingCell, onCellPress, onCellSave, onExpand,
}: {
  record: AppRecord;
  fields: Field[];
  rowIndex: number;
  rowHeight: number;
  editingCell: { recordId: string; fieldId: string } | null;
  onCellPress: (fieldId: string) => void;
  onCellSave: (fieldId: string, value: unknown) => void;
  onExpand: () => void;
}) {
  return (
    <View style={[styles.row, { minHeight: rowHeight }, record.rowColor ? { backgroundColor: record.rowColor } : {}]}>
      {/* Row number + expand */}
      <TouchableOpacity style={styles.rowNumCell} onPress={onExpand} activeOpacity={0.7}>
        <Text style={styles.rowNum}>{rowIndex}</Text>
        <Ionicons name="expand-outline" size={10} color={colors.textSecondary} />
      </TouchableOpacity>

      {fields.map((field) => {
        const isEditing = editingCell?.recordId === record.id && editingCell?.fieldId === field.id;
        const value = record.data[field.id];
        const cellWidth = field.width ?? COL_DEFAULT;

        return (
          <TouchableOpacity
            key={field.id}
            style={[styles.cell, { width: cellWidth, minHeight: rowHeight }, isEditing && styles.cellEditing]}
            onPress={() => onCellPress(field.id)}
            activeOpacity={0.8}
          >
            {isEditing && (field.type === 'text' || field.type === 'number' || field.type === 'url' || field.type === 'email' || field.type === 'phone') ? (
              <TextInput
                style={styles.cellInput}
                value={value !== null && value !== undefined ? String(value) : ''}
                onChangeText={(v) => onCellSave(field.id, v)}
                onBlur={() => {}}
                autoFocus
                onSubmitEditing={() => onCellSave(field.id, value)}
                keyboardType={field.type === 'number' ? 'numeric' : 'default'}
              />
            ) : (
              <View style={styles.cellContent}>
                <CellRenderer field={field} value={value} compact />
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Field header menu ─────────────────────────────────────────────────────────

function FieldHeaderMenu({ fieldId, fields, onEdit, onDelete, onClose }: {
  fieldId: string;
  fields: Field[];
  onEdit: (f: Field) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const field = fields.find((f) => f.id === fieldId);
  if (!field) return null;
  return (
    <View style={styles.fieldMenu}>
      <TouchableOpacity style={styles.fieldMenuItem} onPress={() => onEdit(field)}>
        <Ionicons name="pencil-outline" size={14} color={colors.text} />
        <Text style={styles.fieldMenuText}>필드 편집</Text>
      </TouchableOpacity>
      {!field.isPrimary && (
        <TouchableOpacity style={styles.fieldMenuItem} onPress={() => onDelete(field.id)}>
          <Ionicons name="trash-outline" size={14} color={colors.danger} />
          <Text style={[styles.fieldMenuText, { color: colors.danger }]}>삭제</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.fieldMenuItem} onPress={onClose}>
        <Ionicons name="close" size={14} color={colors.textSecondary} />
        <Text style={styles.fieldMenuText}>닫기</Text>
      </TouchableOpacity>
    </View>
  );
}

const BORDER = StyleSheet.hairlineWidth;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  rowNumCell: {
    width: ROW_NUM_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: BORDER,
    borderRightColor: colors.border,
    flexDirection: 'row',
    gap: 2,
    paddingVertical: 8,
  },
  rowNum: { fontSize: typography.xs, color: colors.textSecondary },
  headerCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRightWidth: BORDER,
    borderRightColor: colors.border,
  },
  headerText: {
    flex: 1,
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
  },
  addFieldBtn: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: BORDER,
    borderBottomColor: colors.border,
  },
  cell: {
    borderRightWidth: BORDER,
    borderRightColor: colors.border,
    justifyContent: 'center',
  },
  cellEditing: {
    borderWidth: 2,
    borderColor: colors.primary,
    zIndex: 10,
  },
  cellContent: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: 'center',
    flex: 1,
  },
  cellInput: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: typography.sm,
    color: colors.text,
    flex: 1,
  },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: BORDER,
    borderBottomColor: colors.border,
  },
  addRowText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    paddingLeft: 8,
  },
  fieldMenu: {
    position: 'absolute',
    top: 40,
    left: ROW_NUM_WIDTH + 8,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...shadow.lg,
    zIndex: 100,
    overflow: 'hidden',
    minWidth: 160,
  },
  fieldMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: BORDER,
    borderBottomColor: colors.border,
  },
  fieldMenuText: { fontSize: typography.base, color: colors.text },
});
