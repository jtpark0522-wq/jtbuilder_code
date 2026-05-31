import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { SelectOption } from '../../types';
import { radius, typography } from './theme';

interface BadgeProps {
  option?: SelectOption;
  label?: string;
  color?: string;
  size?: 'sm' | 'md';
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex ?? '#6B7280').replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 107;
  const g = parseInt(clean.substring(2, 4), 16) || 114;
  const b = parseInt(clean.substring(4, 6), 16) || 128;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function Badge({ option, label, color, size = 'md' }: BadgeProps) {
  const resolvedColor = option?.color ?? color ?? '#6B7280';
  const resolvedLabel = option?.label ?? label ?? '';
  const bg = hexToRgba(resolvedColor, 0.15);
  const isSmall = size === 'sm';
  return (
    <View style={[styles.badge, { backgroundColor: bg }, isSmall && styles.small]}>
      <View style={[styles.dot, { backgroundColor: resolvedColor }, isSmall && styles.dotSmall]} />
      <Text
        style={[styles.label, { color: resolvedColor }, isSmall && styles.labelSmall]}
        numberOfLines={1}
      >
        {resolvedLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.round,
    alignSelf: 'flex-start',
    maxWidth: 160,
  },
  small: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotSmall: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  label: {
    fontSize: typography.sm,
    fontWeight: typography.medium,
  },
  labelSmall: {
    fontSize: typography.xs,
  },
});
