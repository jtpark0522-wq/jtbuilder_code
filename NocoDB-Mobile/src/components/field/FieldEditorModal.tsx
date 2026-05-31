import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Modal, SafeAreaView, ScrollView, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { v4 as uuidv4 } from 'uuid';
import type { Field, FieldType, SelectOption } from '../../types';
import { FieldTypeIcon, FIELD_TYPES } from '../common/icons';
import { colors, radius, shadow, spacing, typography, OPTION_COLORS } from '../common/theme';

interface Props {
  visible: boolean;
  field?: Field | null;
  tableId: string;
  onClose: () => void;
  onSave: (name: string, type: FieldType, meta: Field['meta']) => void;
}

export function FieldEditorModal({ visible, field, tableId, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [type, setType] = useState<FieldType>('text');
  const [meta, setMeta] = useState<Field['meta']>({});
  const [showTypePicker, setShowTypePicker] = useState(false);

  useEffect(() => {
    if (field) {
      setName(field.name);
      setType(field.type);
      setMeta({ ...field.meta });
    } else {
      setName('');
      setType('text');
      setMeta({});
    }
  }, [field, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('오류', '필드 이름을 입력하세요.');
      return;
    }
    onSave(name.trim(), type, meta);
    onClose();
  };

  const fieldInfo = FIELD_TYPES.find((f) => f.type === type);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{field ? '필드 편집' : '필드 추가'}</Text>
          <TouchableOpacity onPress={handleSave} style={styles.headerBtn}>
            <Text style={styles.saveText}>저장</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Name */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>필드 이름</Text>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="필드 이름..."
              placeholderTextColor={colors.textPlaceholder}
              autoFocus={!field}
            />
          </View>

          {/* Type */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>필드 타입</Text>
            <TouchableOpacity style={styles.typePicker} onPress={() => setShowTypePicker(!showTypePicker)}>
              <FieldTypeIcon type={type} size={18} />
              <Text style={styles.typeLabel}>{fieldInfo?.label ?? type}</Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </TouchableOpacity>

            {showTypePicker && (
              <View style={styles.typeGrid}>
                {FIELD_TYPES.map((ft) => (
                  <TouchableOpacity
                    key={ft.type}
                    style={[styles.typeGridItem, type === ft.type && styles.typeGridItemActive]}
                    onPress={() => { setType(ft.type); setMeta({}); setShowTypePicker(false); }}
                    activeOpacity={0.7}
                  >
                    <FieldTypeIcon type={ft.type} size={16} />
                    <Text style={[styles.typeGridLabel, type === ft.type && { color: colors.primary }]}>
                      {ft.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Type-specific settings */}
          <TypeSettings type={type} meta={meta} onChange={setMeta} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ── Type-specific settings ────────────────────────────────────────────────────

function TypeSettings({ type, meta, onChange }: { type: FieldType; meta: Field['meta']; onChange: (m: Field['meta']) => void }) {
  switch (type) {
    case 'select':
    case 'multi_select':
      return <SelectOptionsEditor meta={meta} onChange={onChange} />;
    case 'rating':
      return (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>최대 평점</Text>
          <View style={styles.ratingOptions}>
            {[3, 5, 7, 10].map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.ratingOption, meta.maxRating === n && styles.ratingOptionActive]}
                onPress={() => onChange({ ...meta, maxRating: n })}
              >
                <Text style={[styles.ratingOptionText, meta.maxRating === n && { color: colors.primary }]}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    case 'currency':
      return (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>통화 기호</Text>
          <View style={styles.currencyOptions}>
            {['₩', '$', '€', '¥', '£'].map((sym) => (
              <TouchableOpacity
                key={sym}
                style={[styles.currencyOption, meta.currencySymbol === sym && styles.currencyOptionActive]}
                onPress={() => onChange({ ...meta, currencySymbol: sym })}
              >
                <Text style={[styles.currencyText, meta.currencySymbol === sym && { color: colors.primary }]}>{sym}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    default:
      return null;
  }
}

// ── Select options editor ──────────────────────────────────────────────────────

function SelectOptionsEditor({ meta, onChange }: { meta: Field['meta']; onChange: (m: Field['meta']) => void }) {
  const options: SelectOption[] = meta.options ?? [];

  const addOption = () => {
    const colorIdx = options.length % OPTION_COLORS.length;
    const newOpt: SelectOption = { id: uuidv4(), label: '', color: OPTION_COLORS[colorIdx] };
    onChange({ ...meta, options: [...options, newOpt] });
  };

  const updateOption = (id: string, updates: Partial<SelectOption>) => {
    onChange({ ...meta, options: options.map((o) => (o.id === id ? { ...o, ...updates } : o)) });
  };

  const removeOption = (id: string) => {
    onChange({ ...meta, options: options.filter((o) => o.id !== id) });
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>옵션</Text>
      {options.map((opt) => (
        <View key={opt.id} style={styles.optionRow}>
          {/* Color picker */}
          <TouchableOpacity style={[styles.optionColorDot, { backgroundColor: opt.color }]} />
          <TextInput
            style={styles.optionInput}
            value={opt.label}
            onChangeText={(text) => updateOption(opt.id, { label: text })}
            placeholder="옵션 이름..."
            placeholderTextColor={colors.textPlaceholder}
          />
          {/* Quick color change */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
            {OPTION_COLORS.slice(0, 6).map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.colorDot, { backgroundColor: c }, opt.color === c && styles.colorDotActive]}
                onPress={() => updateOption(opt.id, { color: c })}
              />
            ))}
          </ScrollView>
          <TouchableOpacity onPress={() => removeOption(opt.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity style={styles.addOptionBtn} onPress={addOption}>
        <Ionicons name="add" size={16} color={colors.primary} />
        <Text style={styles.addOptionText}>옵션 추가</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  headerBtn: { minWidth: 60 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: typography.lg, fontWeight: typography.semibold, color: colors.text },
  cancelText: { fontSize: typography.base, color: colors.textSecondary },
  saveText: { fontSize: typography.base, color: colors.primary, fontWeight: typography.semibold, textAlign: 'right' },
  scroll: { flex: 1 },
  section: { backgroundColor: colors.surface, marginTop: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  sectionLabel: { fontSize: typography.sm, fontWeight: typography.semibold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  nameInput: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.lg,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    fontSize: typography.md, color: colors.text, backgroundColor: colors.surface,
  },
  typePicker: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.lg,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    backgroundColor: colors.surface,
  },
  typeLabel: { flex: 1, fontSize: typography.base, color: colors.text },
  typeGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm,
  },
  typeGridItem: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeGridItemActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  typeGridLabel: { fontSize: typography.sm, color: colors.text },
  ratingOptions: { flexDirection: 'row', gap: 8 },
  ratingOption: {
    width: 44, height: 44, borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  ratingOptionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  ratingOptionText: { fontSize: typography.lg, color: colors.text, fontWeight: typography.semibold },
  currencyOptions: { flexDirection: 'row', gap: 8 },
  currencyOption: {
    width: 44, height: 44, borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  currencyOptionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  currencyText: { fontSize: typography.lg, color: colors.text },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionColorDot: { width: 20, height: 20, borderRadius: 10 },
  optionInput: {
    flex: 1, fontSize: typography.base, color: colors.text,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: 8, paddingVertical: 6,
  },
  colorScroll: { maxWidth: 80 },
  colorDot: { width: 18, height: 18, borderRadius: 9, marginHorizontal: 2 },
  colorDotActive: { borderWidth: 2, borderColor: colors.text },
  addOptionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  addOptionText: { fontSize: typography.base, color: colors.primary, fontWeight: typography.medium },
});
