import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Switch, KeyboardAvoidingView, Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Field } from '../../types';
import { colors, spacing, radius, typography, shadow } from '../common/theme';

interface FormViewProps {
  fields: Field[];
  initialData?: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

export function FormView({ fields, initialData = {}, onSubmit, onCancel, isEditing = false }: FormViewProps) {
  const [data, setData] = useState<Record<string, unknown>>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setValue = (fieldId: string, value: unknown) => {
    setData((prev) => ({ ...prev, [fieldId]: value }));
    if (errors[fieldId]) setErrors((prev) => { const e = { ...prev }; delete e[fieldId]; return e; });
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.required && !data[f.id]) {
        newErrors[f.id] = `${f.name}은(는) 필수 항목입니다`;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) onSubmit(data);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.headerBtn}>
          <MaterialIcons name="close" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isEditing ? '레코드 편집' : '새 레코드'}</Text>
        <TouchableOpacity onPress={handleSubmit} style={[styles.headerBtn, styles.submitBtn]}>
          <Text style={styles.submitText}>{isEditing ? '저장' : '추가'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {fields.map((field) => (
          <FieldInput
            key={field.id}
            field={field}
            value={data[field.id]}
            error={errors[field.id]}
            onChange={(val) => setValue(field.id, val)}
          />
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface FieldInputProps {
  field: Field;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}

function FieldInput({ field, value, error, onChange }: FieldInputProps) {
  return (
    <View style={styles.fieldContainer}>
      <View style={styles.fieldLabel}>
        <Text style={styles.fieldName}>{field.name}</Text>
        {field.required && <Text style={styles.required}>*</Text>}
      </View>

      <FieldControl field={field} value={value} onChange={onChange} />

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

function FieldControl({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.type) {
    case 'checkbox':
      return (
        <View style={styles.checkboxRow}>
          <Switch
            value={Boolean(value)}
            onValueChange={onChange}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
          <Text style={typography.body}>{value ? '예' : '아니오'}</Text>
        </View>
      );

    case 'long_text':
      return (
        <TextInput
          style={[styles.input, styles.textArea]}
          value={String(value ?? '')}
          onChangeText={onChange}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          placeholder={`${field.name} 입력...`}
          placeholderTextColor={colors.textDisabled}
        />
      );

    case 'number':
    case 'currency':
    case 'percent':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={(t) => onChange(t ? Number(t) : '')}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.textDisabled}
        />
      );

    case 'date':
    case 'datetime':
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textDisabled}
        />
      );

    case 'select': {
      const opts = field.meta.options ?? [];
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.optionsRow}>
            {opts.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.optionChip, { borderColor: opt.color, backgroundColor: value === opt.label ? opt.color + '20' : 'transparent' }]}
                onPress={() => onChange(value === opt.label ? null : opt.label)}
              >
                <View style={[styles.optionDot, { backgroundColor: opt.color }]} />
                <Text style={[styles.optionText, { color: opt.color }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      );
    }

    case 'multi_select': {
      const opts = field.meta.options ?? [];
      const selected: string[] = Array.isArray(value) ? value as string[] : value ? [String(value)] : [];
      return (
        <View style={styles.optionsWrap}>
          {opts.map((opt) => {
            const isSelected = selected.includes(opt.label);
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.optionChip, { borderColor: opt.color, backgroundColor: isSelected ? opt.color + '20' : 'transparent' }]}
                onPress={() => {
                  const next = isSelected ? selected.filter((s) => s !== opt.label) : [...selected, opt.label];
                  onChange(next);
                }}
              >
                <View style={[styles.optionDot, { backgroundColor: opt.color }]} />
                <Text style={[styles.optionText, { color: opt.color }]}>{opt.label}</Text>
                {isSelected && <MaterialIcons name="check" size={12} color={opt.color} />}
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value ?? 0);
      return (
        <View style={styles.ratingRow}>
          {Array.from({ length: max }, (_, i) => (
            <TouchableOpacity key={i} onPress={() => onChange(i + 1)}>
              <MaterialIcons name="star" size={28} color={i < num ? '#F59E0B' : colors.border} />
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    default:
      return (
        <TextInput
          style={styles.input}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder={`${field.name} 입력...`}
          placeholderTextColor={colors.textDisabled}
          keyboardType={field.type === 'email' ? 'email-address' : field.type === 'phone' ? 'phone-pad' : field.type === 'url' ? 'url' : 'default'}
          autoCapitalize={field.type === 'email' || field.type === 'url' ? 'none' : 'sentences'}
        />
      );
  }
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  headerBtn: { padding: spacing.sm },
  headerTitle: { ...typography.h3 },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.lg },
  submitText: { ...typography.body, fontWeight: '600', color: colors.surface },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  fieldContainer: { gap: spacing.xs },
  fieldLabel: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  fieldName: { ...typography.small, fontWeight: '600', color: colors.textSecondary },
  required: { color: colors.danger },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...typography.body, ...shadow.sm },
  textArea: { height: 100, paddingTop: spacing.sm },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optionsRow: { flexDirection: 'row', gap: spacing.sm },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  optionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.round, borderWidth: 1.5 },
  optionDot: { width: 7, height: 7, borderRadius: 4 },
  optionText: { ...typography.small, fontWeight: '500' },
  ratingRow: { flexDirection: 'row', gap: spacing.sm },
  errorText: { ...typography.caption, color: colors.danger, marginTop: 2 },
});
