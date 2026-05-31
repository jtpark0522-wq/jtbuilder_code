import React, { useState, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView } from '../../types';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

const WEEKS = 8; // how many weeks to show
const DAY_WIDTH = 40;

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function TimelineView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { deleteRecord, duplicateRecord } = useAppStore();
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay()); // start of current week
    return d;
  });

  const startField = fields.find((f) => f.id === view.meta.dateFieldId) ?? fields.find((f) => f.type === 'date' || f.type === 'datetime');
  const endField = fields.find((f) => f.id === view.meta.endDateFieldId) ?? fields.find((f) => (f.type === 'date' || f.type === 'datetime') && f.id !== startField?.id);
  const primaryField = fields.find((f) => f.isPrimary);

  const totalDays = WEEKS * 7;

  // Build day headers
  const days = useMemo(() => {
    return Array.from({ length: totalDays }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [startDate]);

  // Calculate bar position for a record
  const getBarStyle = (record: AppRecord) => {
    if (!startField) return null;
    const rawStart = record.data[startField.id];
    if (!rawStart) return null;

    const start = new Date(String(rawStart));
    const end = endField && record.data[endField.id]
      ? new Date(String(record.data[endField.id]))
      : new Date(start.getTime() + 86400000); // 1 day if no end

    const startOffset = Math.floor((start.getTime() - startDate.getTime()) / 86400000);
    const duration = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));

    if (startOffset + duration < 0 || startOffset > totalDays) return null;

    return {
      left: Math.max(0, startOffset) * DAY_WIDTH,
      width: Math.min(duration, totalDays - startOffset) * DAY_WIDTH - 4,
    };
  };

  const today = new Date().toISOString().split('T')[0];
  const todayOffset = Math.floor((new Date(today).getTime() - startDate.getTime()) / 86400000);

  return (
    <View style={styles.container}>
      {!startField && (
        <View style={styles.warningBanner}>
          <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>날짜 필드가 필요합니다. 날짜 필드를 추가하거나 뷰 설정에서 선택하세요.</Text>
        </View>
      )}

      {/* Navigation */}
      <View style={styles.navBar}>
        <TouchableOpacity style={styles.navBtn} onPress={() => {
          const d = new Date(startDate);
          d.setDate(d.getDate() - 7 * 4);
          setStartDate(d);
        }}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => {
          const d = new Date();
          d.setDate(d.getDate() - d.getDay());
          setStartDate(d);
        }}>
          <Text style={styles.navTitle}>
            {startDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' })} —{' '}
            {days[totalDays - 1].toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => {
          const d = new Date(startDate);
          d.setDate(d.getDate() + 7 * 4);
          setStartDate(d);
        }}>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Date headers */}
          <View style={styles.headerRow}>
            <View style={styles.labelCol} />
            <View style={styles.daysRow}>
              {days.map((d, i) => {
                const isToday = d.toISOString().split('T')[0] === today;
                const isMonStart = d.getDate() === 1;
                const dow = d.getDay();
                return (
                  <View key={i} style={[styles.dayCol, isToday && styles.todayCol]}>
                    {(i === 0 || isMonStart) && (
                      <Text style={styles.monthLabel}>{d.toLocaleDateString('ko-KR', { month: 'short' })}</Text>
                    )}
                    <Text style={[styles.dayNum, isToday && styles.todayNum, dow === 0 && styles.sun]}>
                      {d.getDate()}
                    </Text>
                    <Text style={[styles.dowLabel, dow === 0 && styles.sun]}>
                      {['일', '월', '화', '수', '목', '금', '토'][dow]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Today line */}
          {todayOffset >= 0 && todayOffset < totalDays && (
            <View style={[styles.todayLine, { left: 180 + todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }]} />
          )}

          {/* Records */}
          <ScrollView scrollEnabled={false}>
            {records.map((record) => {
              const bar = getBarStyle(record);
              return (
                <View key={record.id} style={styles.recordRow}>
                  <TouchableOpacity
                    style={styles.labelCol}
                    onPress={() => setExpandedRecord(record)}
                  >
                    <Text style={styles.recordLabel} numberOfLines={1}>
                      {primaryField ? String(record.data[primaryField.id] ?? '제목 없음') : '레코드'}
                    </Text>
                  </TouchableOpacity>
                  <View style={[styles.daysRow, { position: 'relative' }]}>
                    {bar && (
                      <TouchableOpacity
                        style={[styles.bar, { left: bar.left, width: bar.width }]}
                        onPress={() => setExpandedRecord(record)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.barText} numberOfLines={1}>
                          {primaryField ? String(record.data[primaryField.id] ?? '') : ''}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {days.map((_, i) => (
                      <View key={i} style={[styles.dayCell, i % 7 === 0 && styles.weekStart]} />
                    ))}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  warningBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.lg, paddingVertical: 10,
  },
  warningText: { fontSize: typography.sm, color: colors.warning, flex: 1 },
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  navBtn: { padding: 6 },
  navTitle: { fontSize: typography.sm, fontWeight: typography.semibold, color: colors.text },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  labelCol: {
    width: 180,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
    justifyContent: 'center',
  },
  daysRow: {
    flexDirection: 'row',
    minWidth: WEEKS * 7 * DAY_WIDTH,
  },
  dayCol: {
    width: DAY_WIDTH,
    alignItems: 'center',
    paddingVertical: 4,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.borderLight,
    minHeight: 48,
  },
  todayCol: { backgroundColor: colors.primaryLight },
  monthLabel: { fontSize: 9, color: colors.textSecondary, position: 'absolute', top: 0 },
  dayNum: { fontSize: typography.sm, color: colors.text, fontWeight: typography.medium, marginTop: 12 },
  todayNum: { color: colors.primary, fontWeight: typography.bold },
  dowLabel: { fontSize: 9, color: colors.textSecondary },
  sun: { color: colors.error },
  todayLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.primary,
    zIndex: 10,
  },
  recordRow: {
    flexDirection: 'row',
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  recordLabel: {
    fontSize: typography.sm,
    color: colors.text,
    fontWeight: typography.medium,
  },
  dayCell: {
    width: DAY_WIDTH,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.borderLight,
  },
  weekStart: {
    borderRightColor: colors.border,
  },
  bar: {
    position: 'absolute',
    top: 6,
    height: 28,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 6,
    justifyContent: 'center',
    zIndex: 5,
    minWidth: 20,
  },
  barText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: typography.medium,
  },
});
