import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import { BottomSheet } from '../common/BottomSheet';
import { FieldTypeIcon } from '../common/icons';
import type { Field, Filter, FilterOperator } from '../../types';
import { colors, radius, spacing, typography } from '../common/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  fields: Field[];
  filters: Filter[];
  onChange: (filters: Filter[]) => void;
}

const OPERATORS: { op: FilterOperator; label: string; noValue?: boolean }[] = [
  { op: 'eq',           label: '=' },
  { op: 'neq',          label: '≠' },
  { op: 'contains',     label: '포함' },
  { op: 'not_contains', label: '미포함' },
  { op: 'starts_with',  label: '시작' },
  { op: 'ends_with',    label: '끝' },
  { op: 'gt',           label: '>' },
  { op: 'gte',          label: '>=' },
  { op: 'lt',           label: '<' },
  { op: 'lte',          label: '<=' },
  { op: 'is_empty',     label: '비어있음', noValue: true },
  { op: 'is_not_empty', label: '비어있지 않음', noValue: true },
];

export function FilterSheet({ visible, onClose, fields, filters, onChange }: Props) {
  const addFilter = () => {
    const field = fields[0];
    if (!field) return;
    onChange([...filters, { id: uuidv4(), fieldId: field.id, operator: 'contains', value: '', conjunction: 'and' }]);
  };

  const updateFilter = (id: string, updates: Partial<Filter>) => {
    onChange(filters.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const removeFilter = (id: string) => {
    onChange(filters.filter((f) => f.id !== id));
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="필터"
      height={filters.length > 0 ? Math.min(500, 200 + filters.length * 110) : 260}
      rightAction={{ label: '+ 추가', onPress: addFilter }}
    >
      <View style={styles.container}>
        {filters.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="filter-outline" size={32} color={colors.textSecondary} />
            <Text style={styles.emptyText}>필터가 없습니다</Text>
            <Text style={styles.emptySubtext}>+ 추가를 눌러 필터를 만드세요</Text>
          </View>
        ) : (
          filters.map((filter, index) => (
            <FilterRow
              key={filter.id}
              filter={filter}
              fields={fields}
              index={index}
              onUpdate={(updates) => updateFilter(filter.id, updates)}
              onRemove={() => removeFilter(filter.id)}
            />
          ))
        )}
      </View>
    </BottomSheet>
  );
}

function FilterRow({
  filter, fields, index, onUpdate, onRemove,
}: {
  filter: Filter;
  fields: Field[];
  index: number;
  onUpdate: (u: Partial<Filter>) => void;
  onRemove: () => void;
}) {
  const [showFieldPicker, setShowFieldPicker] = useState(false);
  const [showOpPicker, setShowOpPicker] = useState(false);
  const field = fields.find((f) => f.id === filter.fieldId) ?? fields[0];
  const op = OPERATORS.find((o) => o.op === filter.operator) ?? OPERATORS[0];

  return (
    <View style={styles.filterRow}>
      {/* Conjunction */}
      {index > 0 && (
        <TouchableOpacity
          style={styles.conjunctionBtn}
          onPress={() => onUpdate({ conjunction: filter.conjunction === 'and' ? 'or' : 'and' })}
        >
          <Text style={styles.conjunctionText}>{filter.conjunction === 'and' ? 'AND' : 'OR'}</Text>
        </TouchableOpacity>
      )}
      {index === 0 && <Text style={styles.whereText}>WHERE</Text>}

      <View style={styles.filterControls}>
        {/* Field picker */}
        <TouchableOpacity style={styles.pill} onPress={() => setShowFieldPicker(!showFieldPicker)}>
          {field && <FieldTypeIcon type={field.type} size={12} />}
          <Text style={styles.pillText} numberOfLines={1}>{field?.name ?? '필드'}</Text>
          <Ionicons name="chevron-down" size={12} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Operator */}
        <TouchableOpacity style={[styles.pill, styles.opPill]} onPress={() => setShowOpPicker(!showOpPicker)}>
          <Text style={styles.pillText}>{op.label}</Text>
          <Ionicons name="chevron-down" size={12} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Value input */}
        {!op.noValue && (
          <TextInput
            style={styles.valueInput}
            value={filter.value ?? ''}
            onChangeText={(v) => onUpdate({ value: v })}
            placeholder="값..."
            placeholderTextColor={colors.textPlaceholder}
          />
        )}

        {/* Remove */}
        <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Field dropdown */}
      {showFieldPicker && (
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          {fields.map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.dropdownItem, filter.fieldId === f.id && styles.dropdownItemSelected]}
              onPress={() => { onUpdate({ fieldId: f.id }); setShowFieldPicker(false); }}
            >
              <FieldTypeIcon type={f.type} size={13} />
              <Text style={styles.dropdownText}>{f.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Op dropdown */}
      {showOpPicker && (
        <View style={styles.dropdown}>
          {OPERATORS.map((o) => (
            <TouchableOpacity
              key={o.op}
              style={[styles.dropdownItem, filter.operator === o.op && styles.dropdownItemSelected]}
              onPress={() => { onUpdate({ operator: o.op }); setShowOpPicker(false); }}
            >
              <Text style={styles.dropdownText}>{o.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// Lazy import to avoid circular dep issues
const import_TextInput = require('react-native').TextInput;

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: 8 },
  emptyText: { fontSize: typography.base, color: colors.textSecondary, fontWeight: typography.medium },
  emptySubtext: { fontSize: typography.sm, color: colors.textTertiary },
  filterRow: { gap: 6 },
  conjunctionBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.md,
  },
  conjunctionText: { fontSize: typography.xs, fontWeight: typography.bold, color: colors.primary },
  whereText: { fontSize: typography.xs, fontWeight: typography.bold, color: colors.textSecondary, paddingVertical: 4 },
  filterControls: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: radius.md,
    maxWidth: 120,
  },
  opPill: { maxWidth: 80 },
  pillText: { fontSize: typography.sm, color: colors.text, flexShrink: 1 },
  valueInput: {
    flex: 1,
    minWidth: 80,
    fontSize: typography.sm,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  dropdown: {
    maxHeight: 160,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 2,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dropdownItemSelected: { backgroundColor: colors.primaryLight },
  dropdownText: { fontSize: typography.sm, color: colors.text },
});
