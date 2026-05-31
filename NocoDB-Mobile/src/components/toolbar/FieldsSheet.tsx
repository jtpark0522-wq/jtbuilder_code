import React from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '../common/BottomSheet';
import { FieldTypeIcon } from '../common/icons';
import type { Field } from '../../types';
import { colors, radius, spacing, typography } from '../common/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  fields: Field[];
  hiddenFields: string[];
  onChange: (hidden: string[]) => void;
  onAddField?: () => void;
}

export function FieldsSheet({ visible, onClose, fields, hiddenFields, onChange, onAddField }: Props) {
  const toggle = (fieldId: string) => {
    if (hiddenFields.includes(fieldId)) {
      onChange(hiddenFields.filter((id) => id !== fieldId));
    } else {
      onChange([...hiddenFields, fieldId]);
    }
  };

  const hideAll = () => onChange(fields.filter((f) => !f.isPrimary).map((f) => f.id));
  const showAll = () => onChange([]);

  const visibleCount = fields.length - hiddenFields.length;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="필드"
      height="auto"
    >
      <View style={styles.container}>
        {/* Summary bar */}
        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>{visibleCount}개 표시 중</Text>
          <View style={styles.summaryActions}>
            <TouchableOpacity onPress={showAll} style={styles.textBtn}>
              <Text style={styles.textBtnText}>모두 표시</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={hideAll} style={styles.textBtn}>
              <Text style={styles.textBtnText}>모두 숨김</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Field list */}
        {fields.map((field) => {
          const isVisible = !hiddenFields.includes(field.id);
          const isLocked = field.isPrimary;
          return (
            <View key={field.id} style={styles.row}>
              <Ionicons name="reorder-two" size={18} color={colors.textSecondary} />
              <View style={styles.fieldIcon}>
                <FieldTypeIcon type={field.type} size={14} />
              </View>
              <Text style={[styles.fieldName, !isVisible && styles.fieldHidden]}>{field.name}</Text>
              {isLocked ? (
                <Ionicons name="lock-closed-outline" size={16} color={colors.textSecondary} />
              ) : (
                <Switch
                  value={isVisible}
                  onValueChange={() => toggle(field.id)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                  ios_backgroundColor={colors.border}
                />
              )}
            </View>
          );
        })}

        {onAddField && (
          <TouchableOpacity style={styles.addFieldBtn} onPress={onAddField}>
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={styles.addFieldText}>새 필드 추가</Text>
          </TouchableOpacity>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: 2 },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  summaryText: { fontSize: typography.sm, color: colors.textSecondary },
  summaryActions: { flexDirection: 'row', gap: 12 },
  textBtn: {},
  textBtnText: { fontSize: typography.sm, color: colors.primary, fontWeight: typography.medium },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  fieldIcon: { width: 20, alignItems: 'center' },
  fieldName: { flex: 1, fontSize: typography.base, color: colors.text },
  fieldHidden: { color: colors.textSecondary },
  addFieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: spacing.xs,
  },
  addFieldText: { fontSize: typography.base, color: colors.primary, fontWeight: typography.medium },
});
