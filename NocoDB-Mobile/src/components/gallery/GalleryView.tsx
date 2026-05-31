import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Dimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Field } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { colors, spacing, radius, typography, shadow } from '../common/theme';

interface GalleryRecord {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface GalleryViewProps {
  fields: Field[];
  records: GalleryRecord[];
  onRecordPress: (record: GalleryRecord) => void;
  onAddRecord: () => void;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.lg * 3) / 2;

export function GalleryView({ fields, records, onRecordPress, onAddRecord }: GalleryViewProps) {
  const titleField = fields.find((f) => f.isPrimary) ?? fields[0];
  const visibleFields = fields.filter((f) => !f.isPrimary).slice(0, 4);

  const renderItem = ({ item, index }: { item: GalleryRecord | 'add'; index: number }) => {
    if (item === 'add') {
      return (
        <Pressable style={[styles.card, styles.addCard]} onPress={onAddRecord}>
          <MaterialIcons name="add-circle-outline" size={28} color={colors.primary} />
          <Text style={styles.addText}>레코드 추가</Text>
        </Pressable>
      );
    }

    const record = item;
    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => onRecordPress(record)}
      >
        {/* Cover placeholder */}
        <View style={styles.cover}>
          <MaterialIcons name="insert-photo" size={36} color={colors.border} />
        </View>

        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={2}>
            {String(record.data[titleField?.id ?? ''] ?? '제목 없음')}
          </Text>
          {visibleFields.map((f) => {
            const val = record.data[f.id];
            if (!val) return null;
            return (
              <View key={f.id} style={styles.field}>
                <Text style={styles.fieldLabel}>{f.name}</Text>
                <CellRenderer field={f} value={val} compact />
              </View>
            );
          })}
        </View>
      </Pressable>
    );
  };

  const data: (GalleryRecord | 'add')[] = [...records, 'add'];

  return (
    <FlatList
      data={data}
      keyExtractor={(item, i) => (item === 'add' ? 'add' : (item as GalleryRecord).id)}
      renderItem={renderItem}
      numColumns={2}
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.row}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: 100 },
  row: { gap: spacing.md, marginBottom: spacing.md },
  card: { width: CARD_WIDTH, backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow.md },
  cardPressed: { opacity: 0.88, transform: [{ scale: 0.97 }] },
  cover: { height: 100, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.md, gap: spacing.xs },
  title: { ...typography.h4, lineHeight: 20 },
  field: { gap: 2 },
  fieldLabel: { ...typography.caption, color: colors.textSecondary },
  addCard: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, height: 160, gap: spacing.sm },
  addText: { ...typography.small, color: colors.primary },
});
