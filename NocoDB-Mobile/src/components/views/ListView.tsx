import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { SwipeableRow } from '../common/SwipeableRow';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function ListView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { createRecord, deleteRecord, duplicateRecord } = useAppStore();
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);

  const primaryField = fields.find((f) => f.isPrimary);
  const secondaryFields = fields.filter((f) => !hiddenFields.includes(f.id) && !f.isPrimary).slice(0, 3);

  return (
    <View style={styles.container}>
      <FlatList
        data={records}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: record }) => (
          <SwipeableRow
            rightActions={[
              {
                label: '복제',
                icon: 'copy-outline',
                color: colors.info,
                onPress: () => duplicateRecord(record.id, tableId),
              },
              {
                label: '삭제',
                icon: 'trash-outline',
                color: colors.danger,
                onPress: () => deleteRecord(record.id, tableId),
              },
            ]}
            onPress={() => setExpandedRecord(record)}
          >
            <View style={[styles.row, record.rowColor ? { backgroundColor: record.rowColor } : {}]}>
              {/* Checkbox / expand indicator */}
              <View style={styles.rowLeft}>
                <TouchableOpacity onPress={() => setExpandedRecord(record)} style={styles.expandBtn}>
                  <Ionicons name="expand-outline" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <View style={styles.rowContent}>
                {primaryField && (
                  <Text style={styles.primaryText} numberOfLines={1}>
                    {String(record.data[primaryField.id] ?? '제목 없음')}
                  </Text>
                )}
                <View style={styles.secondaryFields}>
                  {secondaryFields
                    .filter((f) => record.data[f.id] !== null && record.data[f.id] !== undefined && record.data[f.id] !== '')
                    .map((field) => (
                      <View key={field.id} style={styles.fieldChip}>
                        <CellRenderer field={field} value={record.data[field.id]} compact />
                      </View>
                    ))}
                </View>
              </View>

              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </View>
          </SwipeableRow>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={
          <TouchableOpacity style={styles.addRow} onPress={() => createRecord(tableId)} activeOpacity={0.7}>
            <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
            <Text style={styles.addRowText}>레코드 추가</Text>
          </TouchableOpacity>
        }
      />

      <RecordExpandModal
        visible={!!expandedRecord}
        record={expandedRecord}
        fields={fields}
        onClose={() => setExpandedRecord(null)}
        onDelete={expandedRecord ? () => deleteRecord(expandedRecord.id, tableId) : undefined}
        onDuplicate={expandedRecord ? () => duplicateRecord(expandedRecord.id, tableId) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  rowLeft: {},
  expandBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  rowContent: { flex: 1, gap: 4 },
  primaryText: {
    fontSize: typography.base,
    fontWeight: typography.medium,
    color: colors.text,
  },
  secondaryFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  fieldChip: {},
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 32 + spacing.sm,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  addRowText: {
    fontSize: typography.base,
    color: colors.primary,
    fontWeight: typography.medium,
  },
});
