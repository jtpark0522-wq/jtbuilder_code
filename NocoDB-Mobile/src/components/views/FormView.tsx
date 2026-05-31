import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Field, AppRecord, View as AppView } from '../../types';
import { FieldValueEditor } from '../record/FieldValueEditor';
import { FieldTypeIcon } from '../common/icons';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function FormView({ tableId, view, fields, records, hiddenFields }: Props) {
  const insets = useSafeAreaInsets();
  const { createRecord } = useAppStore();
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const formFields = fields.filter((f) => !hiddenFields.includes(f.id) && !['created_time', 'last_modified_time', 'created_by', 'auto_number', 'formula', 'lookup', 'rollup'].includes(f.type));

  const handleSubmit = async () => {
    // Validate required fields
    const missing = formFields.filter((f) => f.required && !formData[f.id]);
    if (missing.length > 0) {
      Alert.alert('필수 필드', `${missing.map((f) => f.name).join(', ')} 필드를 채워주세요.`);
      return;
    }
    setSubmitting(true);
    try {
      await createRecord(tableId, formData);
      setSubmitted(true);
    } catch (e) {
      Alert.alert('오류', '제출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({});
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={56} color={colors.success} />
          </View>
          <Text style={styles.successTitle}>제출 완료!</Text>
          <Text style={styles.successText}>레코드가 성공적으로 추가되었습니다.</Text>
          <TouchableOpacity style={styles.submitAgainBtn} onPress={handleReset}>
            <Text style={styles.submitAgainText}>다시 제출하기</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Form header */}
        <View style={styles.formHeader}>
          <Text style={styles.formTitle}>{view.name}</Text>
          <Text style={styles.formSubtitle}>아래 양식을 작성해 주세요</Text>
        </View>

        {/* Fields */}
        {formFields.map((field, index) => (
          <View key={field.id} style={styles.fieldBlock}>
            <View style={styles.fieldLabel}>
              <FieldTypeIcon type={field.type} size={14} />
              <Text style={styles.fieldLabelText}>
                {field.name}
                {field.required && <Text style={styles.required}> *</Text>}
              </Text>
            </View>
            {field.description && (
              <Text style={styles.helpText}>{field.description}</Text>
            )}
            <FieldValueEditor
              field={field}
              value={formData[field.id]}
              onChange={(v) => setFormData((prev) => ({ ...prev, [field.id]: v }))}
            />
          </View>
        ))}

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <Text style={styles.submitBtnText}>제출 중...</Text>
          ) : (
            <>
              <Ionicons name="send" size={16} color="#fff" />
              <Text style={styles.submitBtnText}>제출</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  formHeader: {
    backgroundColor: colors.primary,
    borderRadius: radius['2xl'],
    padding: spacing.xl,
    marginBottom: spacing.sm,
    gap: 6,
  },
  formTitle: {
    fontSize: typography['2xl'],
    fontWeight: typography.bold,
    color: '#fff',
  },
  formSubtitle: {
    fontSize: typography.base,
    color: 'rgba(255,255,255,0.8)',
  },
  fieldBlock: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: 8,
    ...shadow.sm,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fieldLabelText: {
    fontSize: typography.base,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  required: { color: colors.danger },
  helpText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.xl,
    ...shadow.md,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: {
    fontSize: typography.lg,
    fontWeight: typography.semibold,
    color: '#fff',
  },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  successCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing.xxl,
    alignItems: 'center',
    gap: 12,
    ...shadow.lg,
    width: '100%',
    maxWidth: 360,
  },
  successIcon: {},
  successTitle: {
    fontSize: typography['2xl'],
    fontWeight: typography.bold,
    color: colors.text,
  },
  successText: {
    fontSize: typography.base,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  submitAgainBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.xl,
  },
  submitAgainText: {
    fontSize: typography.base,
    color: '#fff',
    fontWeight: typography.semibold,
  },
});
