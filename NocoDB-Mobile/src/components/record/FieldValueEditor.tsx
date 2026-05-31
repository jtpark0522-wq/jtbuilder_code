import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Switch,
  StyleSheet, ScrollView, Platform,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import type { Field, SelectOption } from '../../types';
import { Badge } from '../common/Badge';
import { colors, radius, spacing, typography, shadow, OPTION_COLORS } from '../common/theme';

interface Props {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
}

export function FieldValueEditor({ field, value, onChange }: Props) {
  switch (field.type) {
    case 'text':
    case 'url':
    case 'email':
    case 'phone':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder={`${field.name} 입력...`}
          placeholderTextColor={colors.textPlaceholder}
          keyboardType={field.type === 'email' ? 'email-address' : field.type === 'phone' ? 'phone-pad' : field.type === 'url' ? 'url' : 'default'}
          autoCapitalize="none"
          autoCorrect={false}
        />
      );

    case 'long_text':
      return (
        <TextInput
          style={[styles.input, styles.multiline]}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder={`${field.name} 입력...`}
          placeholderTextColor={colors.textPlaceholder}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      );

    case 'number':
    case 'decimal':
    case 'percent':
      return (
        <TextInput
          style={styles.input}
          value={value !== undefined && value !== null ? String(value) : ''}
          onChangeText={(t) => onChange(t === '' ? null : Number(t))}
          placeholder="0"
          placeholderTextColor={colors.textPlaceholder}
          keyboardType="decimal-pad"
        />
      );

    case 'currency': {
      const sym = field.meta.currencySymbol ?? '₩';
      return (
        <View style={styles.prefixInput}>
          <Text style={styles.prefix}>{sym}</Text>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={(t) => onChange(t === '' ? null : Number(t))}
            placeholder="0"
            placeholderTextColor={colors.textPlaceholder}
            keyboardType="decimal-pad"
          />
        </View>
      );
    }

    case 'checkbox':
      return (
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => onChange(!value)}
          activeOpacity={0.7}
        >
          <MaterialIcons
            name={value ? 'check-box' : 'check-box-outline-blank'}
            size={24}
            color={value ? colors.primary : colors.textSecondary}
          />
          <Text style={styles.checkboxLabel}>{value ? '체크됨' : '체크 안됨'}</Text>
        </TouchableOpacity>
      );

    case 'select':
      return <SelectEditor field={field} value={value as string | null} onChange={onChange} />;

    case 'multi_select':
      return <MultiSelectEditor field={field} value={value as string[]} onChange={onChange} />;

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value ?? 0);
      return (
        <View style={styles.ratingRow}>
          {Array.from({ length: max }, (_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => onChange(i + 1 === num ? 0 : i + 1)}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons
                name={i < num ? 'star' : 'star-outline'}
                size={28}
                color={i < num ? '#F59E0B' : colors.border}
              />
            </TouchableOpacity>
          ))}
          {num > 0 && (
            <TouchableOpacity onPress={() => onChange(0)} style={{ marginLeft: 8 }}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      );
    }

    case 'date':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textPlaceholder}
          keyboardType={Platform.OS === 'android' ? 'default' : 'numbers-and-punctuation'}
        />
      );

    case 'datetime':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD HH:MM"
          placeholderTextColor={colors.textPlaceholder}
        />
      );

    case 'time':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder="HH:MM"
          placeholderTextColor={colors.textPlaceholder}
          keyboardType="numbers-and-punctuation"
        />
      );

    case 'duration': {
      const mins = Number(value ?? 0);
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return (
        <View style={styles.durationRow}>
          <TextInput
            style={[styles.input, styles.durationInput]}
            value={h > 0 ? String(h) : ''}
            onChangeText={(t) => onChange((Number(t) || 0) * 60 + m)}
            placeholder="0"
            placeholderTextColor={colors.textPlaceholder}
            keyboardType="number-pad"
          />
          <Text style={styles.durationLabel}>시간</Text>
          <TextInput
            style={[styles.input, styles.durationInput]}
            value={m > 0 ? String(m) : ''}
            onChangeText={(t) => onChange(h * 60 + (Number(t) || 0))}
            placeholder="0"
            placeholderTextColor={colors.textPlaceholder}
            keyboardType="number-pad"
          />
          <Text style={styles.durationLabel}>분</Text>
        </View>
      );
    }

    case 'formula':
    case 'lookup':
    case 'rollup':
    case 'created_time':
    case 'last_modified_time':
    case 'created_by':
    case 'auto_number':
      return (
        <View style={styles.readonlyBox}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.readonlyText}>{value !== undefined ? String(value) : '자동 계산'}</Text>
        </View>
      );

    default:
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder={`${field.name} 입력...`}
          placeholderTextColor={colors.textPlaceholder}
        />
      );
  }
}

// ── Select Editor ──────────────────────────────────────────────────────────────

function SelectEditor({ field, value, onChange }: { field: Field; value: string | null; onChange: (v: unknown) => void }) {
  const options = field.meta.options ?? [];
  return (
    <View style={styles.optionList}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.id}
          style={[styles.optionItem, value === opt.label && styles.optionSelected]}
          onPress={() => onChange(value === opt.label ? null : opt.label)}
          activeOpacity={0.7}
        >
          <Badge option={opt} />
          {value === opt.label && (
            <Ionicons name="checkmark" size={16} color={colors.primary} />
          )}
        </TouchableOpacity>
      ))}
      {options.length === 0 && (
        <Text style={styles.emptyOptions}>옵션이 없습니다. 필드 설정에서 추가하세요.</Text>
      )}
    </View>
  );
}

// ── Multi Select Editor ────────────────────────────────────────────────────────

function MultiSelectEditor({ field, value, onChange }: { field: Field; value: string[]; onChange: (v: unknown) => void }) {
  const options = field.meta.options ?? [];
  const selected: string[] = Array.isArray(value) ? value : [];

  const toggle = (label: string) => {
    if (selected.includes(label)) {
      onChange(selected.filter((s) => s !== label));
    } else {
      onChange([...selected, label]);
    }
  };

  return (
    <View style={styles.optionList}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt.label);
        return (
          <TouchableOpacity
            key={opt.id}
            style={[styles.optionItem, isSelected && styles.optionSelected]}
            onPress={() => toggle(opt.label)}
            activeOpacity={0.7}
          >
            <Badge option={opt} />
            {isSelected && (
              <Ionicons name="checkmark" size={16} color={colors.primary} />
            )}
          </TouchableOpacity>
        );
      })}
      {options.length === 0 && (
        <Text style={styles.emptyOptions}>옵션이 없습니다. 필드 설정에서 추가하세요.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.base,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 44,
  },
  multiline: {
    minHeight: 100,
    paddingTop: spacing.sm + 2,
  },
  prefixInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  prefix: {
    paddingHorizontal: 12,
    fontSize: typography.base,
    color: colors.textSecondary,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  checkboxLabel: {
    fontSize: typography.base,
    color: colors.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  durationInput: {
    width: 64,
    textAlign: 'center',
  },
  durationLabel: {
    fontSize: typography.base,
    color: colors.textSecondary,
  },
  readonlyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  readonlyText: {
    fontSize: typography.base,
    color: colors.textSecondary,
    fontStyle: 'italic',
    flex: 1,
  },
  optionList: {
    gap: 2,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.lg,
  },
  optionSelected: {
    backgroundColor: colors.primaryLight,
  },
  emptyOptions: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
    padding: spacing.md,
    textAlign: 'center',
  },
});
