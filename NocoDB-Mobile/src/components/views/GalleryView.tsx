import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Field, AppRecord, View as AppView, Attachment } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { RecordExpandModal } from '../record/RecordExpandModal';
import { colors, radius, shadow, spacing, typography } from '../common/theme';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  tableId: string;
  view: AppView;
  fields: Field[];
  records: AppRecord[];
  hiddenFields: string[];
}

export function GalleryView({ tableId, view, fields, records, hiddenFields }: Props) {
  const { createRecord, deleteRecord, duplicateRecord } = useAppStore();
  const [expandedRecord, setExpandedRecord] = useState<AppRecord | null>(null);

  const cols = view.meta.galleryColumns ?? 2;
  const primaryField = fields.find((f) => f.isPrimary);
  const coverField = fields.find((f) => f.id === view.meta.coverFieldId) ?? fields.find((f) => f.type === 'attachment');
  const visibleFields = fields.filter((f) => !hiddenFields.includes(f.id) && !f.isPrimary && f.type !== 'attachment');

  const numColumns = cols;

  return (
    <View style={styles.container}>
      <FlatList
        data={records}
        keyExtractor={(r) => r.id}
        numColumns={numColumns}
        key={`gallery-${numColumns}`}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
        renderItem={({ item: record }) => (
          <GalleryCard
            record={record}
            primaryField={primaryField}
            coverField={coverField}
            visibleFields={visibleFields.slice(0, 4)}
            numColumns={numColumns}
            onPress={() => setExpandedRecord(record)}
          />
        )}
        ListFooterComponent={
          <TouchableOpacity
            style={[styles.addCard, numColumns === 2 && styles.addCardHalf]}
            onPress={() => createRecord(tableId)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color={colors.textSecondary} />
            <Text style={styles.addCardText}>레코드 추가</Text>
          </TouchableOpacity>
        }
      />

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

function GalleryCard({ record, primaryField, coverField, visibleFields, numColumns, onPress }: {
  record: AppRecord;
  primaryField?: Field;
  coverField?: Field;
  visibleFields: Field[];
  numColumns: number;
  onPress: () => void;
}) {
  const coverValue = coverField ? record.data[coverField.id] : null;
  const attachments: Attachment[] = Array.isArray(coverValue) ? coverValue : [];
  const coverImage = attachments.find((a) => a.mimeType?.startsWith('image/'));

  const isHalf = numColumns === 2;

  return (
    <TouchableOpacity
      style={[styles.card, isHalf && styles.cardHalf]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {/* Cover image */}
      <View style={styles.coverArea}>
        {coverImage ? (
          <Image source={{ uri: coverImage.url }} style={styles.coverImage} resizeMode="cover" />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.cardContent}>
        {primaryField && (
          <Text style={styles.cardTitle} numberOfLines={isHalf ? 2 : 1}>
            {String(record.data[primaryField.id] ?? '제목 없음')}
          </Text>
        )}
        {visibleFields
          .filter((f) => record.data[f.id] !== null && record.data[f.id] !== undefined && record.data[f.id] !== '')
          .slice(0, isHalf ? 2 : 4)
          .map((field) => (
            <View key={field.id} style={styles.fieldRow}>
              <Text style={styles.fieldLabel} numberOfLines={1}>{field.name}</Text>
              <CellRenderer field={field} value={record.data[field.id]} compact />
            </View>
          ))}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  grid: { padding: spacing.md, gap: spacing.sm },
  row: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...shadow.sm,
  },
  cardHalf: { flex: 1 },
  coverArea: { height: 120 },
  coverImage: { width: '100%', height: '100%' },
  coverPlaceholder: {
    flex: 1,
    backgroundColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    padding: spacing.md,
    gap: 5,
  },
  cardTitle: {
    fontSize: typography.base,
    fontWeight: typography.semibold,
    color: colors.text,
    marginBottom: 2,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  fieldLabel: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    minWidth: 40,
  },
  addCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: 8,
    marginTop: spacing.sm,
  },
  addCardHalf: { flex: 1 },
  addCardText: { fontSize: typography.sm, color: colors.textSecondary },
});
