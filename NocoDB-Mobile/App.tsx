import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, StatusBar,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { initDatabase, seedDemoData } from './src/db/schema';
import { getBases } from './src/db/queries';
import { HomeScreen } from './src/screens/HomeScreen';
import { BaseScreen } from './src/screens/BaseScreen';
import { TableScreen } from './src/screens/TableScreen';
import { AutomationsScreen } from './src/screens/AutomationsScreen';
import type { Base, Table } from './src/types';
import { colors, radius, shadow, spacing, typography } from './src/components/common/theme';
import { useAppStore } from './src/store/useAppStore';

// ── Navigation types ──────────────────────────────────────────────────────────

type RootScreen = 'home' | 'base' | 'table';
type TabScreen = 'bases' | 'automations' | 'notifications';

// ── Tab bar ───────────────────────────────────────────────────────────────────

function TabBar({
  activeTab,
  onTabChange,
  notifCount,
}: {
  activeTab: TabScreen;
  onTabChange: (tab: TabScreen) => void;
  notifCount: number;
}) {
  const insets = useSafeAreaInsets();

  const tabs: { id: TabScreen; icon: string; label: string }[] = [
    { id: 'bases',        icon: 'grid',           label: '베이스' },
    { id: 'automations',  icon: 'flash',          label: '자동화' },
    { id: 'notifications',icon: 'notifications',  label: '알림' },
  ];

  return (
    <View style={[tabStyles.container, { paddingBottom: insets.bottom }]}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            style={tabStyles.tab}
            onPress={() => onTabChange(tab.id)}
            activeOpacity={0.7}
          >
            <View style={tabStyles.iconWrapper}>
              <Ionicons
                name={isActive ? (tab.icon as any) : (`${tab.icon}-outline` as any)}
                size={22}
                color={isActive ? colors.primary : colors.textSecondary}
              />
              {tab.id === 'notifications' && notifCount > 0 && (
                <View style={tabStyles.badge}>
                  <Text style={tabStyles.badgeText}>{notifCount > 9 ? '9+' : notifCount}</Text>
                </View>
              )}
            </View>
            <Text style={[tabStyles.label, isActive && tabStyles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const tabStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    ...shadow.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    gap: 3,
  },
  iconWrapper: { position: 'relative' },
  label: { fontSize: 10, color: colors.textSecondary, fontWeight: '400' },
  labelActive: { color: colors.primary, fontWeight: '600' },
  badge: {
    position: 'absolute',
    top: -3,
    right: -6,
    backgroundColor: colors.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },
});

// ── Notifications screen ──────────────────────────────────────────────────────

function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { notifications, markNotificationRead, clearNotifications } = useAppStore();

  return (
    <View style={[nStyles.container, { paddingTop: insets.top }]}>
      <View style={nStyles.header}>
        <Text style={nStyles.title}>알림</Text>
        {notifications.length > 0 && (
          <TouchableOpacity onPress={clearNotifications}>
            <Text style={nStyles.clearText}>모두 지우기</Text>
          </TouchableOpacity>
        )}
      </View>
      {notifications.length === 0 ? (
        <View style={nStyles.empty}>
          <Ionicons name="notifications-off-outline" size={40} color={colors.textSecondary} />
          <Text style={nStyles.emptyTitle}>알림 없음</Text>
          <Text style={nStyles.emptyText}>새로운 알림이 여기에 표시됩니다</Text>
        </View>
      ) : (
        notifications.map((n) => (
          <TouchableOpacity
            key={n.id}
            style={[nStyles.item, !n.read && nStyles.itemUnread]}
            onPress={() => markNotificationRead(n.id)}
          >
            <View style={nStyles.itemIcon}>
              <Ionicons
                name={n.type === 'automation' ? 'flash' : 'information-circle'}
                size={18}
                color={n.read ? colors.textSecondary : colors.primary}
              />
            </View>
            <View style={nStyles.itemContent}>
              <Text style={nStyles.itemTitle}>{n.title}</Text>
              <Text style={nStyles.itemBody}>{n.body}</Text>
              <Text style={nStyles.itemTime}>{new Date(n.createdAt).toLocaleString('ko-KR')}</Text>
            </View>
            {!n.read && <View style={nStyles.unreadDot} />}
          </TouchableOpacity>
        ))
      )}
    </View>
  );
}

const nStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  title: { fontSize: typography.xl, fontWeight: typography.bold, color: colors.text },
  clearText: { fontSize: typography.sm, color: colors.primary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  emptyText: { fontSize: typography.base, color: colors.textSecondary },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  itemUnread: { backgroundColor: colors.primaryLight },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: { flex: 1, gap: 3 },
  itemTitle: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.text },
  itemBody: { fontSize: typography.sm, color: colors.textSecondary },
  itemTime: { fontSize: typography.xs, color: colors.textTertiary },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 6 },
});

// ── Root app ──────────────────────────────────────────────────────────────────

function AppContent() {
  const [ready, setReady] = useState(false);
  const [rootScreen, setRootScreen] = useState<RootScreen>('home');
  const [activeTab, setActiveTab] = useState<TabScreen>('bases');
  const [activeBase, setActiveBase] = useState<Base | null>(null);
  const [activeTable, setActiveTable] = useState<Table | null>(null);
  const { notifications } = useAppStore();

  useEffect(() => {
    async function init() {
      await initDatabase();
      const existing = await getBases();
      if (existing.length === 0) {
        await seedDemoData();
      }
      setReady(true);
    }
    init();
  }, []);

  if (!ready) {
    return (
      <View style={styles.splash}>
        <View style={styles.splashLogo}>
          <Ionicons name="grid" size={36} color="#fff" />
        </View>
        <Text style={styles.splashTitle}>NocoDB</Text>
        <Text style={styles.splashSub}>Mobile</Text>
        <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }

  // In-base navigation (no tab bar)
  if (rootScreen === 'table' && activeTable && activeBase) {
    return (
      <TableScreen
        table={activeTable}
        base={activeBase}
        onBack={() => setRootScreen('base')}
      />
    );
  }

  if (rootScreen === 'base' && activeBase) {
    return (
      <BaseScreen
        base={activeBase}
        onBack={() => { setRootScreen('home'); setActiveBase(null); }}
        onTableSelect={(table) => {
          setActiveTable(table);
          setRootScreen('table');
        }}
      />
    );
  }

  // Home level — show tab bar
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {activeTab === 'bases' && (
          <HomeScreen
            onBaseSelect={(base) => {
              setActiveBase(base);
              setRootScreen('base');
            }}
          />
        )}
        {activeTab === 'automations' && activeBase && (
          <AutomationsScreen base={activeBase} />
        )}
        {activeTab === 'automations' && !activeBase && (
          <View style={styles.noBase}>
            <Ionicons name="flash-outline" size={40} color={colors.textSecondary} />
            <Text style={styles.noBaseTitle}>베이스를 먼저 선택하세요</Text>
            <TouchableOpacity style={styles.noBaseBtn} onPress={() => setActiveTab('bases')}>
              <Text style={styles.noBaseBtnText}>베이스 탭으로 이동</Text>
            </TouchableOpacity>
          </View>
        )}
        {activeTab === 'notifications' && <NotificationsScreen />}
      </View>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} notifCount={unreadCount} />
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
        <AppContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 4,
  },
  splashLogo: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
    ...shadow.lg,
  },
  splashTitle: { fontSize: 32, fontWeight: '800', color: colors.text },
  splashSub: { fontSize: 16, color: colors.textSecondary, fontWeight: '500' },
  noBase: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.background,
  },
  noBaseTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  noBaseBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.xl,
    marginTop: spacing.sm,
  },
  noBaseBtnText: { fontSize: typography.base, color: '#fff', fontWeight: typography.semibold },
});
