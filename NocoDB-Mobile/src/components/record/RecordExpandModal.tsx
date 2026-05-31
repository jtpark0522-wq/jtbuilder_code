import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Modal, SafeAreaView, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Field, AppRecord } from '../../types';
import { FieldValueEditor } from './FieldValueEditor';
import { FieldTypeIcon } from '../common/icons';
import { colors, shadow, spacing, typography, radius } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  visible: boolean;
  record: AppRecord | null;
  fields: Field[];
  onClose: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
}

export function RecordExpandModal({ visible, record, fields, onClose, onDelete, onDuplicate }: Props) {
  const insets = useSafeAreaInsets();
  const { updateRecord } = useAppStore();
  const [localData, setLocalData] = useState<Record<string, unknown>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  // Sync local data when record changes
  React.useEffect(() => {
    if (record) {
      setLocalData({ ...record.data });
      setIsDirty(false);
    }
  }, [record?.id]);

  const handleChange = useCallback((fieldId: string, value: unknown) => {
    setLocalData((prev) => ({ ...prev, [fieldId]: value }));
    setIsDirty(true);
  }, []);

  const handleSave = async () => {
    if (!record || !isDirty) { onClose(); return; }
    await updateRecord(record.id, record.tableId, localData);
    setIsDirty(false);
    onClose();
  };

  const handleClose = () => {
    if (isDirty) {
      Alert.alert('저장하지 않고 닫기', '변경사항이 있습니다. 저장하지 않고 닫으시겠습니까?', [
        { text: '취소', style: 'cancel' },
        { text: '닫기', style: 'destructive', onPress: onClose },
        { text: '저장', onPress: handleSave },
      ]);
    } else {
      onClose();
    }
  };

  const visibleFields = fields.filter((f) => !f.hidden);
  const primaryField = visibleFields.find((f) => f.isPrimary);
  const otherFields = visibleFields.filter((f) => !f.isPrimary);

  if (!record) return null;

  const primaryValue = localData[primaryField?.id ?? ''];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {primaryValue ? String(primaryValue) : '레코드'}
              </Text>
            </View>

            <View style={styles.headerRight}>
              {isDirty && (
                <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>저장</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setShowMenu(true)} style={styles.headerBtn}>
                <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Fields */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Primary field */}
            {primaryField && (
              <View style={styles.fieldSection}>
                <View style={styles.fieldHeader}>
                  <FieldTypeIcon type={primaryField.type} size={14} />
                  <Text style={styles.fieldName}>{primaryField.name}</Text>
                  {primaryField.required && <Text style={styles.required}>*</Text>}
                </View>
                <FieldValueEditor
                  field={primaryField}
                  value={localData[primaryField.id]}
                  onChange={(v) => handleChange(primaryField.id, v)}
                />
              </View>
            )}

            {/* Divider */}
            <View style={styles.divider} />

            {/* Other fields */}
            {otherFields.map((field) => (
              <View key={field.id} style={styles.fieldSection}>
                <View style={styles.fieldHeader}>
                  <FieldTypeIcon type={field.type} size={14} />
                  <Text style={styles.fieldName}>{field.name}</Text>
                  {field.required && <Text style={styles.required}>*</Text>}
                </View>
                <FieldValueEditor
                  field={field}
                  value={localData[field.id]}
                  onChange={(v) => handleChange(field.id, v)}
                />
              </View>
            ))}

            {/* Metadata */}
            <View style={styles.metaSection}>
              <View style={styles.metaRow}>
                <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.metaText}>
                  생성: {new Date(record.createdAt).toLocaleString('ko-KR')}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="create-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.metaText}>
                  수정: {new Date(record.updatedAt).toLocaleString('ko-KR')}
                </Text>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {/* Context menu */}
      {showMenu && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setShowMenu(false)}>
          <TouchableOpacity style={styles.menuOverlay} onPress={() => setShowMenu(false)} activeOpacity={1}>
            <View style={[styles.menu, { top: insets.top + 56, right: spacing.lg }]}>
              {onDuplicate && (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => { setShowMenu(false); onDuplicate(); }}
                >
                  <Ionicons name="copy-outline" size={16} color={colors.text} />
                  <Text style={styles.menuItemText}>레코드 복제</Text>
                </TouchableOpacity>
              )}
              {onDelete && (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenu(false);
                    Alert.alert('레코드 삭제', '이 레코드를 삭제하시겠습니까?', [
                      { text: '취소', style: 'cancel' },
                      { text: '삭제', style: 'destructive', onPress: () => { onDelete(); onClose(); } },
                    ]);
                  }}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  <Text style={[styles.menuItemText, { color: colors.danger }]}>레코드 삭제</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.semibold,
    color: colors.text,
    textAlign: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  saveBtnText: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: '#fff',
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  fieldSection: {
    gap: 6,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fieldName: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    flex: 1,
  },
  required: {
    fontSize: typography.sm,
    color: colors.danger,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  metaSection: {
    marginTop: spacing.xl,
    gap: 6,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: typography.xs,
    color: colors.textSecondary,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: colors.overlayLight,
  },
  menu: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    ...shadow.lg,
    overflow: 'hidden',
    minWidth: 180,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuItemText: {
    fontSize: typography.base,
    color: colors.text,
  },
});
