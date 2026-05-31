import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import { BottomSheet } from '../common/BottomSheet';
import { FieldTypeIcon } from '../common/icons';
import type { Field, Sort } from '../../types';
import { colors, radius, spacing, typography } from '../common/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  fields: Field[];
  sorts: Sort[];
  onChange: (sorts: Sort[]) => void;
}

export function SortSheet({ visible, onClose, fields, sorts, onChange }: Props) {
  const addSort = () => {
    const used = sorts.map((s) => s.fieldId);
    const field = fields.find((f) => !used.includes(f.id)) ?? fields[0];
    if (!field) return;
    onChange([...sorts, { id: uuidv4(), fieldId: field.id, direction: 'asc' }]);
  };

  const updateSort = (id: string, updates: Partial<Sort>) => {
    onChange(sorts.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const removeSort = (id: string) => onChange(sorts.filter((s) => s.id !== id));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="정렬"
      height={Math.min(500, 220 + sorts.length * 70)}
      rightAction={{ label: '+ 추가', onPress: addSort }}
    >
      <View style={styles.container}>
        {sorts.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="swap-vertical-outline" size={32} color={colors.textSecondary} />
            <Text style={styles.emptyText}>정렬이 없습니다</Text>
            <Text style={styles.emptySubtext}>+ 추가를 눌러 정렬을 만드세요</Text>
          </View>
        ) : (
          sorts.map((sort, i) => {
            const field = fields.find((f) => f.id === sort.fieldId);
            return (
              <View key={sort.id} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Ionicons name="reorder-two" size={18} color={colors.textSecondary} />
                  {field && <FieldTypeIcon type={field.type} size={14} />}
                  <Text style={styles.fieldName}>{field?.name ?? '필드'}</Text>
                </View>
                <View style={styles.rowRight}>
                  {/* Direction toggle */}
                  <TouchableOpacity
                    style={styles.dirBtn}
                    onPress={() => updateSort(sort.id, { direction: sort.direction === 'asc' ? 'desc' : 'asc' })}
                  >
                    <Ionicons
                      name={sort.direction === 'asc' ? 'arrow-up' : 'arrow-down'}
                      size={14}
                      color={colors.primary}
                    />
                    <Text style={styles.dirText}>{sort.direction === 'asc' ? 'A→Z' : 'Z→A'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeSort(sort.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: 8 },
  emptyText: { fontSize: typography.base, color: colors.textSecondary, fontWeight: typography.medium },
  emptySubtext: { fontSize: typography.sm, color: colors.textTertiary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldName: { fontSize: typography.base, color: colors.text, flex: 1 },
  dirBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  dirText: { fontSize: typography.sm, color: colors.primary, fontWeight: typography.medium },
});
