import React, { useState, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { Badge } from '../common/Badge';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

const CARD_WIDTH = 260;

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function KanbanView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { createRecord, deleteRecord, duplicateRecord, updateRecord } = useAppStore();
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);

  const groupField = fields.find((f) => f.id === view.meta.groupByFieldId);
  const primaryField = fields.find((f) => f.isPrimary);
  const visibleFields = fields.filter((f) => !hiddenFields.includes(f.id) && !f.isPrimary);

  // Build columns from select options (or unique values)
  const columns = useMemo(() => {
    if (!groupField) return [{ id: '__none__', label: '그룹 없음', color: '#6B7280', records }];

    if (groupField.type === 'select' || groupField.type === 'multi_select') {
      const opts = groupField.meta.options ?? [];
      const cols = opts.map((opt) => ({
        id: opt.id,
        label: opt.label,
        color: opt.color,
        records: records.filter((r) => {
          const v = r.data[groupField.id];
          if (Array.isArray(v)) return v.includes(opt.label);
          return v === opt.label;
        }),
      }));
      // Uncategorized
      const categorized = new Set(cols.flatMap((c) => c.records.map((r) => r.id)));
      const uncat = records.filter((r) => !categorized.has(r.id));
      if (uncat.length > 0) {
        cols.push({ id: '__none__', label: '미분류', color: '#9CA3AF', records: uncat });
      }
      return cols;
    }

    // Generic grouping by unique values
    const values = [...new Set(records.map((r) => String(r.data[groupField.id] ?? '미분류')))];
    return values.map((v) => ({
      id: v,
      label: v,
      color: '#6B7280',
      records: records.filter((r) => String(r.data[groupField.id] ?? '미분류') === v),
    }));
  }, [groupField, records]);

  const handleAddRecord = async (groupValue: string) => {
    if (!groupField) { await createRecord(tableId); return; }
    await createRecord(tableId, { [groupField.id]: groupValue === '미분류' ? null : groupValue });
  };

  return (
    <View style={styles.container}>
      {!groupField && (
        <View style={styles.noGroupBanner}>
          <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
          <Text style={styles.noGroupText}>칸반 뷰에는 그룹화 필드가 필요합니다. 뷰 설정에서 선택하세요.</Text>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.board}
        snapToInterval={CARD_WIDTH + spacing.md}
        decelerationRate="fast"
      >
        {columns.map((col) => (
          <View key={col.id} style={styles.column}>
            {/* Column header */}
            <View style={styles.colHeader}>
              <View style={[styles.colDot, { backgroundColor: col.color }]} />
              <Text style={styles.colTitle} numberOfLines={1}>{col.label}</Text>
              <View style={styles.colCount}>
                <Text style={styles.colCountText}>{col.records.length}</Text>
              </View>
            </View>

            {/* Cards */}
            <FlatList
              data={col.records}
              keyExtractor={(r) => r.id}
              scrollEnabled={false}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item: record }) => (
                <KanbanCard
                  record={record}
                  primaryField={primaryField}
                  visibleFields={visibleFields.slice(0, 4)}
                  onPress={() => setExpandedRecord(record)}
                />
              )}
            />

            {/* Add card */}
            <TouchableOpacity
              style={styles.addCard}
              onPress={() => handleAddRecord(col.label)}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={16} color={colors.textSecondary} />
              <Text style={styles.addCardText}>카드 추가</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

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

function KanbanCard({
  record, primaryField, visibleFields, onPress,
}: {
  record: AppRecord;
  primaryField?: Field;
  visibleFields: Field[];
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Primary (title) */}
      {primaryField && (
        <Text style={styles.cardTitle} numberOfLines={2}>
          {String(record.data[primaryField.id] ?? '제목 없음')}
        </Text>
      )}

      {/* Other fields */}
      {visibleFields
        .filter((f) => record.data[f.id] !== null && record.data[f.id] !== undefined && record.data[f.id] !== '')
        .map((field) => (
          <View key={field.id} style={styles.cardField}>
            <CellRenderer field={field} value={record.data[field.id]} compact />
          </View>
        ))}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.kanbanBg },
  noGroupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  noGroupText: { fontSize: typography.sm, color: colors.warning, flex: 1 },
  board: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  column: {
    width: CARD_WIDTH,
    backgroundColor: colors.borderLight,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 8,
    minHeight: 200,
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  colDot: { width: 10, height: 10, borderRadius: 5 },
  colTitle: {
    flex: 1,
    fontSize: typography.base,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  colCount: {
    backgroundColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  colCountText: { fontSize: typography.xs, color: colors.textSecondary, fontWeight: typography.semibold },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: 6,
    ...shadow.sm,
  },
  cardTitle: {
    fontSize: typography.base,
    fontWeight: typography.medium,
    color: colors.text,
  },
  cardField: {},
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    marginTop: 4,
  },
  addCardText: { fontSize: typography.sm, color: colors.textSecondary },
});
