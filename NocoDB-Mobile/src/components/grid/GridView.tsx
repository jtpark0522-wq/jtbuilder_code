import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Pressable, Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Field } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { colors, spacing, radius, typography, shadow } from '../common/theme';

const ROW_HEIGHT = 44;
const INDEX_COL_WIDTH = 48;

interface GridRecord {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface GridViewProps {
  fields: Field[];
  records: GridRecord[];
  onRecordPress: (record: GridRecord) => void;
  onAddRecord: () => void;
  onAddField: () => void;
  onDeleteRecord: (id: string) => void;
}

export function GridView({ fields, records, onRecordPress, onAddRecord, onAddField, onDeleteRecord }: GridViewProps) {
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const handleRowLongPress = useCallback((record: GridRecord) => {
    setSelectedRow(record.id);
    Alert.alert('레코드 옵션', '', [
      { text: '편집', onPress: () => { setSelectedRow(null); onRecordPress(record); } },
      { text: '삭제', style: 'destructive', onPress: () => { setSelectedRow(null); onDeleteRecord(record.id); } },
      { text: '취소', style: 'cancel', onPress: () => setSelectedRow(null) },
    ]);
  }, [onRecordPress, onDeleteRecord]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} ref={scrollRef} stickyHeaderIndices={[0]}>
        <View>
          <View style={styles.headerRow}>
            <View style={[styles.indexCell, styles.headerCell]}>
              <Text style={styles.headerIndexText}>#</Text>
            </View>
            {fields.map((field) => (
              <View key={field.id} style={[styles.cell, styles.headerCell, { width: field.width ?? 180 }]}>
                <FieldTypeIcon type={field.type} />
                <Text style={styles.headerText} numberOfLines={1}>{field.name}</Text>
                {field.required && <Text style={styles.required}>*</Text>}
              </View>
            ))}
            <TouchableOpacity style={[styles.cell, styles.headerCell, styles.addFieldBtn]} onPress={onAddField}>
              <MaterialIcons name="add" size={18} color={colors.textSecondary} />
              <Text style={styles.addFieldText}>필드 추가</Text>
            </TouchableOpacity>
          </View>

          {/* Rows */}
          <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
            {records.map((record, index) => (
              <Pressable
                key={record.id}
                style={[styles.row, selectedRow === record.id && styles.selectedRow, index % 2 === 1 && styles.alternateRow]}
                onPress={() => onRecordPress(record)}
                onLongPress={() => handleRowLongPress(record)}
              >
                <View style={[styles.indexCell, styles.dataCell]}>
                  <Text style={styles.indexText}>{index + 1}</Text>
                </View>
                {fields.map((field) => (
                  <View key={field.id} style={[styles.cell, styles.dataCell, { width: field.width ?? 180 }]}>
                    <CellRenderer field={field} value={record.data[field.id]} compact />
                  </View>
                ))}
                <View style={[styles.cell, styles.dataCell, { width: 120 }]} />
              </Pressable>
            ))}

            {/* Add Row */}
            <TouchableOpacity style={styles.addRowBtn} onPress={onAddRecord}>
              <View style={styles.indexCell}>
                <MaterialIcons name="add" size={16} color={colors.primary} />
              </View>
              <Text style={styles.addRowText}>행 추가</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={onAddRecord}>
        <MaterialIcons name="add" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

function FieldTypeIcon({ type }: { type: Field['type'] }) {
  const iconMap: Record<string, string> = {
    text: 'text-fields',
    number: 'tag',
    date: 'event',
    datetime: 'access-time',
    checkbox: 'check-box',
    select: 'arrow-drop-down-circle',
    multi_select: 'list',
    url: 'link',
    email: 'email',
    phone: 'phone',
    currency: 'attach-money',
    percent: 'percent',
    rating: 'star',
    long_text: 'notes',
    attachment: 'attach-file',
    lookup: 'search',
    rollup: 'functions',
    link: 'link',
  };
  return <MaterialIcons name={(iconMap[type] ?? 'text-fields') as any} size={13} color={colors.textSecondary} style={{ marginRight: 4 }} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  headerRow: { flexDirection: 'row', backgroundColor: colors.surfaceVariant, borderBottomWidth: 2, borderBottomColor: colors.border },
  headerCell: { backgroundColor: colors.surfaceVariant },
  headerText: { ...typography.small, fontWeight: '600', color: colors.textSecondary, flex: 1 },
  headerIndexText: { ...typography.small, fontWeight: '600', color: colors.textSecondary },
  required: { color: colors.danger, marginLeft: 2 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  alternateRow: { backgroundColor: colors.surfaceVariant + '60' },
  selectedRow: { backgroundColor: colors.primary + '10' },
  cell: { height: ROW_HEIGHT, paddingHorizontal: 10, justifyContent: 'center', borderRightWidth: 1, borderRightColor: colors.border },
  indexCell: { width: INDEX_COL_WIDTH, height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: colors.border },
  dataCell: { flexDirection: 'row', alignItems: 'center' },
  indexText: { ...typography.caption, color: colors.textDisabled },
  addFieldBtn: { width: 120, flexDirection: 'row', alignItems: 'center', gap: 4 },
  addFieldText: { ...typography.small, color: colors.textSecondary },
  addRowBtn: { flexDirection: 'row', alignItems: 'center', height: ROW_HEIGHT, borderBottomWidth: 1, borderBottomColor: colors.border },
  addRowText: { ...typography.small, color: colors.primary, marginLeft: 4 },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.xl, width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadow.lg },
});
