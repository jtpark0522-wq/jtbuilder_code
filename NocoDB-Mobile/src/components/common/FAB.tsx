import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing, typography } from './theme';

interface FABAction {
  icon: string;
  label: string;
  color?: string;
  onPress: () => void;
}

interface FABProps {
  onPress?: () => void;
  icon?: string;
  actions?: FABAction[];
  color?: string;
  bottom?: number;
}

export function FAB({ onPress, icon = 'add', actions, color = colors.primary, bottom = 0 }: FABProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const rotation = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  const hasActions = actions && actions.length > 0;

  const toggle = () => {
    const toOpen = !open;
    setOpen(toOpen);
    Animated.parallel([
      Animated.spring(rotation, {
        toValue: toOpen ? 1 : 0,
        useNativeDriver: true,
        damping: 15,
        stiffness: 200,
      }),
      Animated.spring(scale, {
        toValue: toOpen ? 1 : 0,
        useNativeDriver: true,
        damping: 15,
        stiffness: 200,
      }),
    ]).start();
  };

  const handlePress = hasActions ? toggle : onPress;

  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });

  return (
    <View style={[styles.container, { bottom: insets.bottom + 16 + bottom }]}>
      {/* Sub actions */}
      {hasActions && open && (
        <Animated.View style={[styles.actions, { opacity: scale, transform: [{ scale }] }]}>
          {actions!.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={styles.actionRow}
              onPress={() => { toggle(); action.onPress(); }}
              activeOpacity={0.8}
            >
              <Text style={styles.actionLabel}>{action.label}</Text>
              <View style={[styles.actionBtn, { backgroundColor: action.color ?? colors.primary }]}>
                <Ionicons name={action.icon as any} size={20} color="#fff" />
              </View>
            </TouchableOpacity>
          ))}
        </Animated.View>
      )}

      {/* Main FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: color }]}
        onPress={handlePress}
        activeOpacity={0.85}
      >
        <Animated.View style={{ transform: [{ rotate: hasActions ? rotate : '0deg' }] }}>
          <Ionicons name={icon as any} size={26} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: spacing.lg,
    alignItems: 'flex-end',
    zIndex: 100,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lg,
  },
  actions: {
    marginBottom: spacing.sm,
    gap: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'flex-end',
  },
  actionLabel: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.text,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.md,
    ...shadow.sm,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.md,
  },
});
