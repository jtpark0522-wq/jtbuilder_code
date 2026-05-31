import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import type { Field, Attachment } from '../../types';
import { Badge } from './Badge';
import { colors, typography, radius, spacing } from './theme';

interface CellRendererProps {
  field: Field;
  value: unknown;
  compact?: boolean;
}

export function CellRenderer({ field, value, compact = false }: CellRendererProps) {
  if (value === null || value === undefined || value === '') {
    return <Text style={styles.empty}>—</Text>;
  }

  switch (field.type) {
    // ── Boolean ──────────────────────────────────────────────────────────────
    case 'checkbox':
      return (
        <MaterialIcons
          name={value ? 'check-box' : 'check-box-outline-blank'}
          size={18}
          color={value ? colors.primary : colors.textDisabled}
        />
      );

    // ── Select ────────────────────────────────────────────────────────────────
    case 'select': {
      const opts = field.meta.options ?? [];
      const opt = opts.find((o) => o.label === value);
      if (!opt) return <Text style={styles.text}>{String(value)}</Text>;
      return <Badge option={opt} size={compact ? 'sm' : 'md'} />;
    }

    // ── Multi Select ──────────────────────────────────────────────────────────
    case 'multi_select': {
      const opts = field.meta.options ?? [];
      const values: string[] = Array.isArray(value)
        ? value
        : String(value).split(',').map((v) => v.trim()).filter(Boolean);
      const limit = compact ? 2 : 5;
      return (
        <View style={styles.multiSelect}>
          {values.slice(0, limit).map((v, i) => {
            const opt = opts.find((o) => o.label === v);
            return opt
              ? <Badge key={i} option={opt} size="sm" />
              : <Badge key={i} label={v} color="#6B7280" size="sm" />;
          })}
          {values.length > limit && (
            <Text style={styles.overflow}>+{values.length - limit}</Text>
          )}
        </View>
      );
    }

    // ── Rating ────────────────────────────────────────────────────────────────
    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value);
      return (
        <View style={styles.row}>
          {Array.from({ length: max }, (_, i) => (
            <Ionicons
              key={i}
              name={i < num ? 'star' : 'star-outline'}
              size={14}
              color={i < num ? '#F59E0B' : colors.border}
            />
          ))}
        </View>
      );
    }

    // ── URL ───────────────────────────────────────────────────────────────────
    case 'url': {
      const urlStr = String(value);
      return (
        <TouchableOpacity onPress={() => Linking.openURL(urlStr)} activeOpacity={0.7}>
          <Text style={styles.link} numberOfLines={1}>{urlStr}</Text>
        </TouchableOpacity>
      );
    }

    // ── Email ─────────────────────────────────────────────────────────────────
    case 'email': {
      const emailStr = String(value);
      return (
        <TouchableOpacity onPress={() => Linking.openURL(`mailto:${emailStr}`)} activeOpacity={0.7}>
          <Text style={styles.link} numberOfLines={1}>{emailStr}</Text>
        </TouchableOpacity>
      );
    }

    // ── Phone ─────────────────────────────────────────────────────────────────
    case 'phone': {
      const phoneStr = String(value);
      return (
        <TouchableOpacity onPress={() => Linking.openURL(`tel:${phoneStr}`)} activeOpacity={0.7}>
          <Text style={styles.link} numberOfLines={1}>{phoneStr}</Text>
        </TouchableOpacity>
      );
    }

    // ── Long Text ─────────────────────────────────────────────────────────────
    case 'long_text':
      return (
        <Text style={styles.text} numberOfLines={compact ? 2 : 4}>
          {String(value)}
        </Text>
      );

    // ── Numbers ───────────────────────────────────────────────────────────────
    case 'number':
    case 'decimal': {
      const num = Number(value);
      return <Text style={styles.text}>{isNaN(num) ? String(value) : num.toLocaleString('ko-KR')}</Text>;
    }

    case 'currency': {
      const sym = field.meta.currencySymbol ?? '₩';
      const num = Number(value);
      return <Text style={styles.text}>{sym}{isNaN(num) ? String(value) : num.toLocaleString('ko-KR')}</Text>;
    }

    case 'percent': {
      const num = Number(value);
      return (
        <View style={styles.row}>
          <Text style={styles.text}>{isNaN(num) ? String(value) : `${num}%`}</Text>
          {!compact && !isNaN(num) && (
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, num))}%` as any }]} />
            </View>
          )}
        </View>
      );
    }

    // ── Date / Time ───────────────────────────────────────────────────────────
    case 'date': {
      try {
        const d = new Date(String(value));
        return <Text style={styles.text}>{d.toLocaleDateString('ko-KR')}</Text>;
      } catch {
        return <Text style={styles.text}>{String(value)}</Text>;
      }
    }

    case 'datetime': {
      try {
        const d = new Date(String(value));
        return (
          <Text style={styles.text}>
            {d.toLocaleDateString('ko-KR')} {d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        );
      } catch {
        return <Text style={styles.text}>{String(value)}</Text>;
      }
    }

    case 'time':
      return <Text style={styles.text}>{String(value)}</Text>;

    case 'duration': {
      const mins = Number(value);
      if (isNaN(mins)) return <Text style={styles.text}>{String(value)}</Text>;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return <Text style={styles.text}>{h > 0 ? `${h}시간 ` : ''}{m > 0 ? `${m}분` : ''}</Text>;
    }

    // ── Attachment ────────────────────────────────────────────────────────────
    case 'attachment': {
      const attachments: Attachment[] = Array.isArray(value) ? value : [];
      if (attachments.length === 0) return <Text style={styles.empty}>—</Text>;
      return (
        <View style={styles.attachments}>
          {attachments.slice(0, compact ? 2 : 4).map((att, i) => {
            const isImage = att.mimeType?.startsWith('image/');
            return isImage ? (
              <Image key={i} source={{ uri: att.url }} style={styles.attachThumb} />
            ) : (
              <View key={i} style={styles.attachFile}>
                <Ionicons name="document" size={14} color={colors.textSecondary} />
                <Text style={styles.attachName} numberOfLines={1}>{att.name}</Text>
              </View>
            );
          })}
          {attachments.length > (compact ? 2 : 4) && (
            <View style={styles.attachMore}>
              <Text style={styles.attachMoreText}>+{attachments.length - (compact ? 2 : 4)}</Text>
            </View>
          )}
        </View>
      );
    }

    // ── Computed ──────────────────────────────────────────────────────────────
    case 'formula':
    case 'lookup':
    case 'rollup':
      return <Text style={[styles.text, styles.computed]} numberOfLines={1}>{String(value)}</Text>;

    case 'auto_number':
      return <Text style={[styles.text, styles.autoNum]}>{String(value)}</Text>;

    case 'created_time':
    case 'last_modified_time': {
      try {
        const d = new Date(String(value));
        return <Text style={[styles.text, styles.meta]}>{d.toLocaleDateString('ko-KR')}</Text>;
      } catch {
        return <Text style={[styles.text, styles.meta]}>{String(value)}</Text>;
      }
    }

    // ── Default ───────────────────────────────────────────────────────────────
    default:
      return <Text style={styles.text} numberOfLines={1}>{String(value)}</Text>;
  }
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: colors.textDisabled, fontStyle: 'italic' },
  text: { fontSize: 13, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  multiSelect: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  link: { fontSize: 13, color: colors.primary, textDecorationLine: 'underline' },
  overflow: { fontSize: 11, color: colors.textSecondary },
  computed: { color: colors.textSecondary, fontStyle: 'italic' },
  autoNum: { fontSize: 12, color: colors.textTertiary ?? '#9CA3AF', fontWeight: '500' },
  meta: { fontSize: 12, color: colors.textSecondary },
  progressBg: {
    flex: 1,
    height: 4,
    backgroundColor: colors.borderLight,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginLeft: 6,
    minWidth: 40,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  attachments: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  attachThumb: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.borderLight,
  },
  attachFile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.borderLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  attachName: { fontSize: 11, color: colors.textSecondary, maxWidth: 60 },
  attachMore: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachMoreText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
});
