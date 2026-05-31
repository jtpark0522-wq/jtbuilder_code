import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Field } from '../../types';
import { Badge } from './Badge';
import { colors, typography } from './theme';

interface CellRendererProps {
  field: Field;
  value: unknown;
  compact?: boolean;
}

const OPTION_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#6B7280'];

export function CellRenderer({ field, value, compact = false }: CellRendererProps) {
  if (value === null || value === undefined || value === '') {
    return <Text style={styles.empty}>—</Text>;
  }

  switch (field.type) {
    case 'checkbox':
      return (
        <MaterialIcons
          name={value ? 'check-box' : 'check-box-outline-blank'}
          size={18}
          color={value ? colors.primary : colors.textDisabled}
        />
      );

    case 'select': {
      const opts = field.meta.options ?? [];
      const opt = opts.find((o) => o.label === value);
      return <Badge label={String(value)} color={opt?.color ?? colors.primary} size={compact ? 'sm' : 'md'} />;
    }

    case 'multi_select': {
      const opts = field.meta.options ?? [];
      const values = Array.isArray(value) ? value : String(value).split(',').map((v) => v.trim());
      return (
        <View style={styles.multiSelect}>
          {values.slice(0, compact ? 2 : 5).map((v, i) => {
            const opt = opts.find((o) => o.label === v);
            return <Badge key={i} label={v} color={opt?.color ?? OPTION_COLORS[i % OPTION_COLORS.length]} size="sm" />;
          })}
          {values.length > (compact ? 2 : 5) && (
            <Text style={styles.overflow}>+{values.length - (compact ? 2 : 5)}</Text>
          )}
        </View>
      );
    }

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value);
      return (
        <View style={styles.row}>
          {Array.from({ length: max }, (_, i) => (
            <MaterialIcons key={i} name="star" size={14} color={i < num ? '#F59E0B' : colors.border} />
          ))}
        </View>
      );
    }

    case 'url':
      return (
        <Text style={[typography.body, styles.link]} numberOfLines={1}>
          {String(value)}
        </Text>
      );

    case 'long_text':
      return (
        <Text style={typography.body} numberOfLines={compact ? 2 : 4}>
          {String(value)}
        </Text>
      );

    case 'number':
    case 'currency':
    case 'percent': {
      const prefix = field.type === 'currency' ? (field.meta.currencySymbol ?? '₩') : '';
      const suffix = field.type === 'percent' ? '%' : '';
      return <Text style={typography.body}>{prefix}{Number(value).toLocaleString()}{suffix}</Text>;
    }

    case 'date':
    case 'datetime': {
      try {
        const d = new Date(String(value));
        return <Text style={typography.body}>{d.toLocaleDateString('ko-KR')}</Text>;
      } catch {
        return <Text style={typography.body}>{String(value)}</Text>;
      }
    }

    default:
      return <Text style={typography.body} numberOfLines={1}>{String(value)}</Text>;
  }
}

const styles = StyleSheet.create({
  empty: { ...typography.body, color: colors.textDisabled, fontStyle: 'italic' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  multiSelect: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  link: { color: colors.primary, textDecorationLine: 'underline' },
  overflow: { ...typography.small, color: colors.textSecondary },
});
