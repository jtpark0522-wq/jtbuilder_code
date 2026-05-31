import React, { useState, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView } from '../../types';
import { Badge } from '../common/Badge';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function CalendarView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { createRecord, deleteRecord, duplicateRecord } = useAppStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const dateField = fields.find((f) => f.id === view.meta.dateFieldId) ?? fields.find((f) => f.type === 'date' || f.type === 'datetime');
  const primaryField = fields.find((f) => f.isPrimary);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: Array<{ date: Date | null; dateStr: string | null }> = [];

    // Leading empty cells
    for (let i = 0; i < firstDay; i++) {
      days.push({ date: null, dateStr: null });
    }
    // Month days
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const dateStr = date.toISOString().split('T')[0];
      days.push({ date, dateStr });
    }
    // Trailing empty cells to fill 6 rows
    while (days.length < 42) days.push({ date: null, dateStr: null });
    return days;
  }, [year, month]);

  // Map records to dates
  const recordsByDate = useMemo(() => {
    if (!dateField) return {};
    const map: Record<string, AppRecord[]> = {};
    for (const record of records) {
      const raw = record.data[dateField.id];
      if (!raw) continue;
      try {
        const dateStr = new Date(String(raw)).toISOString().split('T')[0];
        if (!map[dateStr]) map[dateStr] = [];
        map[dateStr].push(record);
      } catch {}
    }
    return map;
  }, [records, dateField]);

  const today = new Date().toISOString().split('T')[0];

  const selectedRecords = selectedDate ? (recordsByDate[selectedDate] ?? []) : [];

  return (
    <View style={styles.container}>
      {!dateField && (
        <View style={styles.warningBanner}>
          <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>날짜 필드가 없습니다. 날짜/날짜+시간 필드를 추가하세요.</Text>
        </View>
      )}

      {/* Navigation */}
      <View style={styles.navBar}>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => setCurrentDate(new Date(year, month - 1, 1))}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setCurrentDate(new Date())}>
          <Text style={styles.navTitle}>{year}년 {MONTHS[month]}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => setCurrentDate(new Date(year, month + 1, 1))}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Day headers */}
      <View style={styles.dayHeaders}>
        {DAYS.map((d, i) => (
          <Text key={d} style={[styles.dayHeader, i === 0 && styles.sunday, i === 6 && styles.saturday]}>
            {d}
          </Text>
        ))}
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {calendarDays.map((cell, i) => {
          const { date, dateStr } = cell;
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDate;
          const cellRecords = dateStr ? (recordsByDate[dateStr] ?? []) : [];
          const dow = i % 7;

          return (
            <TouchableOpacity
              key={i}
              style={[
                styles.cell,
                isSelected && styles.cellSelected,
                !date && styles.cellEmpty,
              ]}
              onPress={() => date && setSelectedDate(isSelected ? null : dateStr)}
              disabled={!date}
              activeOpacity={0.7}
            >
              {date && (
                <>
                  <View style={[styles.dayNum, isToday && styles.todayNum]}>
                    <Text style={[
                      styles.dayText,
                      isToday && styles.todayText,
                      dow === 0 && styles.sundayText,
                      dow === 6 && styles.saturdayText,
                    ]}>
                      {date.getDate()}
                    </Text>
                  </View>
                  {cellRecords.slice(0, 2).map((r, ri) => (
                    <View key={r.id} style={styles.eventDot}>
                      <Text style={styles.eventText} numberOfLines={1}>
                        {primaryField ? String(r.data[primaryField.id] ?? '') : '레코드'}
                      </Text>
                    </View>
                  ))}
                  {cellRecords.length > 2 && (
                    <Text style={styles.moreText}>+{cellRecords.length - 2}</Text>
                  )}
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected date records */}
      {selectedDate && (
        <View style={styles.selectedPanel}>
          <View style={styles.selectedHeader}>
            <Text style={styles.selectedTitle}>
              {new Date(selectedDate).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}
            </Text>
            <TouchableOpacity
              onPress={() => createRecord(tableId, dateField ? { [dateField.id]: selectedDate } : {})}
              style={styles.addEventBtn}
            >
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={styles.addEventText}>추가</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={selectedRecords}
            keyExtractor={(r) => r.id}
            scrollEnabled={false}
            renderItem={({ item: record }) => (
              <TouchableOpacity style={styles.eventItem} onPress={() => setExpandedRecord(record)}>
                <View style={styles.eventIndicator} />
                <Text style={styles.eventItemText} numberOfLines={1}>
                  {primaryField ? String(record.data[primaryField.id] ?? '제목 없음') : '레코드'}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.noEventsText}>이 날짜에 이벤트가 없습니다</Text>
            }
          />
        </View>
      )}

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

const CELL_SIZE = 100 / 7;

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
    paddingHorizontal: spacing.lg, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  navBtn: { padding: 6 },
  navTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  dayHeaders: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    paddingVertical: 8,
  },
  sunday: { color: colors.error },
  saturday: { color: colors.primary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${CELL_SIZE}%` as any,
    minHeight: 72,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 3,
  },
  cellEmpty: { backgroundColor: colors.background },
  cellSelected: { backgroundColor: colors.primaryLight },
  dayNum: {
    width: 22, height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  todayNum: { backgroundColor: colors.primary },
  dayText: { fontSize: typography.xs, color: colors.text, fontWeight: typography.medium },
  todayText: { color: '#fff', fontWeight: typography.bold },
  sundayText: { color: colors.error },
  saturdayText: { color: colors.primary },
  eventDot: {
    backgroundColor: colors.primaryLight,
    borderRadius: 2,
    paddingHorizontal: 3,
    paddingVertical: 1,
    marginBottom: 1,
  },
  eventText: { fontSize: 9, color: colors.primary, fontWeight: '500' },
  moreText: { fontSize: 9, color: colors.textSecondary },
  selectedPanel: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    maxHeight: 240,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  selectedTitle: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.text },
  addEventBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addEventText: { fontSize: typography.sm, color: colors.primary, fontWeight: typography.medium },
  eventItem: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: spacing.lg, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  eventIndicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  eventItemText: { flex: 1, fontSize: typography.base, color: colors.text },
  noEventsText: {
    fontSize: typography.sm, color: colors.textSecondary,
    textAlign: 'center', padding: spacing.lg,
  },
});
