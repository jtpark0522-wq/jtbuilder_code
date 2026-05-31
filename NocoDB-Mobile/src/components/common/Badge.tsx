import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { radius, typography } from './theme';

interface BadgeProps {
  label: string;
  color?: string;
  size?: 'sm' | 'md';
}

export function Badge({ label, color = '#6B7280', size = 'md' }: BadgeProps) {
  const bg = color + '20';
  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: color + '40' }, size === 'sm' && styles.sm]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }, size === 'sm' && styles.labelSm]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.round,
    borderWidth: 1,
    gap: 4,
  },
  sm: { paddingHorizontal: 6, paddingVertical: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { ...typography.small, fontWeight: '500' },
  labelSm: { fontSize: 11 },
});
