import React, { useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from './theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 60;
const ACTION_WIDTH = 72;

interface SwipeAction {
  label: string;
  icon: string;
  color: string;
  onPress: () => void;
}

interface SwipeableRowProps {
  children: React.ReactNode;
  leftActions?: SwipeAction[];
  rightActions?: SwipeAction[];
  onPress?: () => void;
}

export function SwipeableRow({ children, leftActions = [], rightActions = [], onPress }: SwipeableRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const lastOffset = useRef(0);

  const rightActionsWidth = rightActions.length * ACTION_WIDTH;
  const leftActionsWidth = leftActions.length * ACTION_WIDTH;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 5 && Math.abs(gs.dy) < 20,
      onPanResponderGrant: () => {
        translateX.setOffset(lastOffset.current);
        translateX.setValue(0);
      },
      onPanResponderMove: (_, gs) => {
        const dx = gs.dx;
        const currentOffset = lastOffset.current;
        if (dx > 0 && currentOffset >= leftActionsWidth) return;
        if (dx < 0 && currentOffset <= -rightActionsWidth) return;
        translateX.setValue(dx);
      },
      onPanResponderRelease: (_, gs) => {
        translateX.flattenOffset();
        const current = lastOffset.current + gs.dx;

        if (rightActions.length > 0 && current < -SWIPE_THRESHOLD) {
          // snap to show right actions
          lastOffset.current = -rightActionsWidth;
          Animated.spring(translateX, { toValue: -rightActionsWidth, useNativeDriver: true, damping: 20, stiffness: 200 }).start();
        } else if (leftActions.length > 0 && current > SWIPE_THRESHOLD) {
          // snap to show left actions
          lastOffset.current = leftActionsWidth;
          Animated.spring(translateX, { toValue: leftActionsWidth, useNativeDriver: true, damping: 20, stiffness: 200 }).start();
        } else {
          // snap back
          lastOffset.current = 0;
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 250 }).start();
        }
      },
    })
  ).current;

  const close = () => {
    lastOffset.current = 0;
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 250 }).start();
  };

  return (
    <View style={styles.container}>
      {/* Left actions */}
      {leftActions.length > 0 && (
        <View style={[styles.actionsLeft, { width: leftActionsWidth }]}>
          {leftActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.action, { backgroundColor: action.color, width: ACTION_WIDTH }]}
              onPress={() => { close(); action.onPress(); }}
              activeOpacity={0.8}
            >
              <Ionicons name={action.icon as any} size={20} color="#fff" />
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Right actions */}
      {rightActions.length > 0 && (
        <View style={[styles.actionsRight, { width: rightActionsWidth }]}>
          {rightActions.map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.action, { backgroundColor: action.color, width: ACTION_WIDTH }]}
              onPress={() => { close(); action.onPress(); }}
              activeOpacity={0.8}
            >
              <Ionicons name={action.icon as any} size={20} color="#fff" />
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Content */}
      <Animated.View
        style={[styles.content, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.7}
          disabled={!onPress}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actionsLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },
  actionsRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    flexDirection: 'row',
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  actionLabel: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    backgroundColor: colors.surface,
  },
});
