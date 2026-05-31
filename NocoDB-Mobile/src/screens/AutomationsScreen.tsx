import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Base, Automation } from '../types';
import { useAppStore } from '../store/useAppStore';
import { BottomSheet, SheetRow } from '../components/common/BottomSheet';
import { colors, radius, shadow, spacing, typography } from '../components/common/theme';

interface Props {
  base: Base;
}

const TRIGGER_LABELS: Record<string, string> = {
  record_created: '레코드 생성 시',
  record_updated: '레코드 수정 시',
  record_deleted: '레코드 삭제 시',
  scheduled: '예약 실행',
  button: '버튼 클릭 시',
};

const ACTION_LABELS: Record<string, string> = {
  send_notification: '알림 발송',
  update_record: '레코드 수정',
  create_record: '레코드 생성',
  webhook: 'Webhook 호출',
  script: '스크립트 실행',
};

export function AutomationsScreen({ base }: Props) {
  const insets = useSafeAreaInsets();
  const { automations, loadAutomations, createAutomation, updateAutomation, deleteAutomation } = useAppStore();
  const [showNew, setShowNew] = useState(false);
  const [selected, setSelected] = useState<Automation | null>(null);

  React.useEffect(() => { loadAutomations(base.id); }, [base.id]);

  const baseAutomations = automations[base.id] ?? [];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="flash" size={22} color={colors.primary} />
        <Text style={styles.headerTitle}>자동화</Text>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => setShowNew(true)}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.createBtnText}>새 자동화</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={baseAutomations}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="flash-outline" size={40} color={colors.textSecondary} />
            </View>
            <Text style={styles.emptyTitle}>자동화가 없습니다</Text>
            <Text style={styles.emptyText}>자동화를 만들어 반복 작업을 자동으로 처리하세요</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowNew(true)}>
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.emptyBtnText}>첫 자동화 만들기</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item: automation }) => (
          <TouchableOpacity
            style={styles.automationCard}
            onPress={() => setSelected(automation)}
            activeOpacity={0.85}
          >
            <View style={[styles.automationIcon, { backgroundColor: automation.enabled ? colors.primaryLight : colors.borderLight }]}>
              <Ionicons name="flash" size={20} color={automation.enabled ? colors.primary : colors.textSecondary} />
            </View>
            <View style={styles.automationInfo}>
              <Text style={styles.automationName}>{automation.name}</Text>
              <Text style={styles.automationMeta}>
                {TRIGGER_LABELS[automation.trigger.type] ?? automation.trigger.type}
                {' → '}
                {automation.actions.length > 0
                  ? ACTION_LABELS[automation.actions[0].type] ?? automation.actions[0].type
                  : '액션 없음'}
              </Text>
              {automation.lastRunAt && (
                <Text style={styles.automationRun}>
                  최근 실행: {new Date(automation.lastRunAt).toLocaleString('ko-KR')}
                </Text>
              )}
            </View>
            <Switch
              value={automation.enabled}
              onValueChange={(v) => updateAutomation(automation.id, { enabled: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
              ios_backgroundColor={colors.border}
            />
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      />

      {/* New automation sheet */}
      <BottomSheet visible={showNew} onClose={() => setShowNew(false)} title="자동화 추가">
        <View style={styles.sheetContent}>
          <Text style={styles.sheetDesc}>트리거를 선택하세요</Text>
          {Object.entries(TRIGGER_LABELS).map(([type, label]) => (
            <SheetRow
              key={type}
              icon={<Ionicons name="flash-outline" size={18} color={colors.primary} />}
              label={label}
              onPress={async () => {
                setShowNew(false);
                await createAutomation(base.id, label);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Automation detail sheet */}
      {selected && (
        <BottomSheet
          visible={!!selected}
          onClose={() => setSelected(null)}
          title={selected.name}
          height={500}
        >
          <View style={styles.sheetContent}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>트리거</Text>
              <Text style={styles.detailValue}>{TRIGGER_LABELS[selected.trigger.type] ?? selected.trigger.type}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>실행 횟수</Text>
              <Text style={styles.detailValue}>{selected.runCount}회</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>상태</Text>
              <Text style={[styles.detailValue, { color: selected.enabled ? colors.success : colors.textSecondary }]}>
                {selected.enabled ? '활성화' : '비활성화'}
              </Text>
            </View>

            <View style={styles.detailDivider} />

            <SheetRow
              icon={<Ionicons name="play-circle-outline" size={18} color={colors.success} />}
              label="수동 실행"
              onPress={() => {
                useAppStore.getState().addNotification({
                  type: 'automation',
                  title: `"${selected.name}" 실행됨`,
                  body: '자동화가 수동으로 실행되었습니다.',
                  read: false,
                });
                setSelected(null);
              }}
            />
            <SheetRow
              icon={<Ionicons name="trash-outline" size={18} color={colors.danger} />}
              label="자동화 삭제"
              destructive
              onPress={() => {
                deleteAutomation(selected.id, base.id);
                setSelected(null);
              }}
            />
          </View>
        </BottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  headerTitle: { flex: 1, fontSize: typography.xl, fontWeight: typography.bold, color: colors.text },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.lg,
  },
  createBtnText: { fontSize: typography.sm, color: '#fff', fontWeight: typography.semibold },
  list: { padding: spacing.md, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: typography.xl, fontWeight: typography.semibold, color: colors.text },
  emptyText: { fontSize: typography.base, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 40 },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.xl,
    marginTop: spacing.sm,
  },
  emptyBtnText: { fontSize: typography.base, color: '#fff', fontWeight: typography.semibold },
  automationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
    ...shadow.sm,
  },
  automationIcon: {
    width: 44, height: 44, borderRadius: radius.xl,
    alignItems: 'center', justifyContent: 'center',
  },
  automationInfo: { flex: 1, gap: 3 },
  automationName: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.text },
  automationMeta: { fontSize: typography.sm, color: colors.textSecondary },
  automationRun: { fontSize: typography.xs, color: colors.textTertiary },
  sheetContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  sheetDesc: { fontSize: typography.sm, color: colors.textSecondary, paddingVertical: spacing.sm },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  detailLabel: { flex: 1, fontSize: typography.base, color: colors.textSecondary },
  detailValue: { fontSize: typography.base, color: colors.text, fontWeight: typography.medium },
  detailDivider: { height: spacing.sm },
});
