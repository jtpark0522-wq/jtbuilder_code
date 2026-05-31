import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Animated,
  ScrollView,
  Platform,
  Dimensions,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing, typography } from './theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  height?: number | 'auto' | 'full';
  showHandle?: boolean;
  showCloseButton?: boolean;
  rightAction?: { label: string; onPress: () => void; color?: string };
  scrollable?: boolean;
}

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  height = 'auto',
  showHandle = true,
  showCloseButton = true,
  rightAction,
  scrollable = true,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 25,
          stiffness: 280,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const sheetHeight =
    height === 'full'
      ? SCREEN_HEIGHT * 0.92
      : height === 'auto'
      ? undefined
      : height;

  const Content = scrollable ? ScrollView : View;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.wrapper} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View style={[styles.backdrop, { opacity }]} />
        </TouchableWithoutFeedback>

        {/* Sheet */}
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY }], maxHeight: SCREEN_HEIGHT * 0.92 },
            sheetHeight ? { height: sheetHeight } : {},
          ]}
        >
          {showHandle && <View style={styles.handle} />}

          {/* Header */}
          {(title || showCloseButton || rightAction) && (
            <View style={styles.header}>
              {showCloseButton ? (
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              ) : (
                <View style={styles.headerSpacer} />
              )}

              {title && <Text style={styles.title}>{title}</Text>}

              {rightAction ? (
                <TouchableOpacity onPress={rightAction.onPress} style={styles.rightBtn}>
                  <Text style={[styles.rightBtnText, { color: rightAction.color ?? colors.primary }]}>
                    {rightAction.label}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.headerSpacer} />
              )}
            </View>
          )}

          {/* Content */}
          <Content
            style={styles.content}
            {...(scrollable
              ? {
                  contentContainerStyle: { paddingBottom: insets.bottom + spacing.lg },
                  showsVerticalScrollIndicator: false,
                  keyboardShouldPersistTaps: 'handled',
                }
              : {})}
          >
            {children}
          </Content>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Reusable section / row components ────────────────────────────────────────

interface SheetSectionProps {
  title?: string;
  children: React.ReactNode;
}

export function SheetSection({ title, children }: SheetSectionProps) {
  return (
    <View style={sheetStyles.section}>
      {title && <Text style={sheetStyles.sectionTitle}>{title}</Text>}
      {children}
    </View>
  );
}

interface SheetRowProps {
  icon?: React.ReactNode;
  label: string;
  sublabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export function SheetRow({ icon, label, sublabel, right, onPress, destructive, disabled }: SheetRowProps) {
  return (
    <TouchableOpacity
      style={[sheetStyles.row, disabled && sheetStyles.rowDisabled]}
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.6}
    >
      {icon && <View style={sheetStyles.rowIcon}>{icon}</View>}
      <View style={sheetStyles.rowContent}>
        <Text style={[sheetStyles.rowLabel, destructive && sheetStyles.destructive]}>{label}</Text>
        {sublabel && <Text style={sheetStyles.rowSublabel}>{sublabel}</Text>}
      </View>
      {right && <View style={sheetStyles.rowRight}>{right}</View>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    ...shadow.xl,
    overflow: 'hidden',
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: { width: 32 },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  rightBtn: { minWidth: 32, alignItems: 'flex-end' },
  rightBtnText: { fontSize: typography.base, fontWeight: typography.semibold },
  content: { flex: undefined },
});

const sheetStyles = StyleSheet.create({
  section: {
    paddingTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: 12,
  },
  rowDisabled: { opacity: 0.4 },
  rowIcon: { width: 24, alignItems: 'center' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: typography.base, color: colors.text, fontWeight: typography.regular },
  rowSublabel: { fontSize: typography.sm, color: colors.textSecondary, marginTop: 2 },
  rowRight: {},
  destructive: { color: colors.danger },
});
