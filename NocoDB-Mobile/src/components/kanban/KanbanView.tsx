import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Field } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { colors, spacing, radius, typography, shadow } from '../common/theme';

interface KanbanRecord {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface KanbanViewProps {
  fields: Field[];
  records: KanbanRecord[];
  groupByFieldId: string;
  onRecordPress: (record: KanbanRecord) => void;
  onAddRecord: (groupValue?: string) => void;
}

export function KanbanView({ fields, records, groupByFieldId, onRecordPress, onAddRecord }: KanbanViewProps) {
  const groupField = fields.find((f) => f.id === groupByFieldId);
  const titleField = fields.find((f) => f.isPrimary) ?? fields[0];

  const groups = useMemo(() => {
    const opts = groupField?.meta?.options ?? [];
    const groupMap: Record<string, KanbanRecord[]> = { '미분류': [] };
    opts.forEach((o) => { groupMap[o.label] = []; });

    records.forEach((r) => {
      const val = String(r.data[groupByFieldId] ?? '');
      if (val && groupMap[val] !== undefined) {
        groupMap[val].push(r);
      } else {
        groupMap['미분류'].push(r);
      }
    });

    return opts.map((o) => ({ label: o.label, color: o.color, records: groupMap[o.label] ?? [] }))
      .concat([{ label: '미분류', color: colors.textDisabled, records: groupMap['미분류'] }]);
  }, [records, groupByFieldId, groupField]);

  const visibleFields = fields.filter((f) => !f.isPrimary && f.id !== groupByFieldId).slice(0, 3);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {groups.map((group) => (
        <View key={group.label} style={styles.column}>
          {/* Column Header */}
          <View style={[styles.columnHeader, { borderTopColor: group.color }]}>
            <View style={[styles.dot, { backgroundColor: group.color }]} />
            <Text style={styles.columnTitle} numberOfLines={1}>{group.label}</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{group.records.length}</Text>
            </View>
          </View>

          {/* Cards */}
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.cards} nestedScrollEnabled>
            {group.records.map((record) => (
              <Pressable
                key={record.id}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                onPress={() => onRecordPress(record)}
              >
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {String(record.data[titleField?.id ?? ''] ?? '제목 없음')}
                </Text>
                {visibleFields.map((f) => {
                  const val = record.data[f.id];
                  if (!val) return null;
                  return (
                    <View key={f.id} style={styles.cardField}>
                      <Text style={styles.cardFieldLabel} numberOfLines={1}>{f.name}</Text>
                      <CellRenderer field={f} value={val} compact />
                    </View>
                  );
                })}
              </Pressable>
            ))}

            <TouchableOpacity style={styles.addCard} onPress={() => onAddRecord(group.label)}>
              <MaterialIcons name="add" size={16} color={colors.textSecondary} />
              <Text style={styles.addCardText}>카드 추가</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  );
}

const COLUMN_WIDTH = 280;

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, flexDirection: 'row', alignItems: 'flex-start' },
  column: { width: COLUMN_WIDTH, backgroundColor: colors.background, borderRadius: radius.lg, overflow: 'hidden', maxHeight: '90%' },
  columnHeader: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface, borderTopWidth: 3, gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  columnTitle: { ...typography.h4, flex: 1 },
  countBadge: { backgroundColor: colors.border, borderRadius: radius.round, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  cards: { padding: spacing.sm, gap: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs, ...shadow.sm },
  cardPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  cardTitle: { ...typography.h4, lineHeight: 20 },
  cardField: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardFieldLabel: { ...typography.caption, color: colors.textSecondary, width: 60 },
  addCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, gap: 4 },
  addCardText: { ...typography.small, color: colors.textSecondary },
});
