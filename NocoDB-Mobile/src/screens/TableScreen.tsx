import React, { useEffect, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Base, Table, View as AppView } from '../types';
import { useAppStore } from '../store/useAppStore';
import { ViewToolbar } from '../components/toolbar/ViewToolbar';
import { GridView } from '../components/views/GridView';
import { KanbanView } from '../components/views/KanbanView';
import { GalleryView } from '../components/views/GalleryView';
import { FormView } from '../components/views/FormView';
import { CalendarView } from '../components/views/CalendarView';
import { TimelineView } from '../components/views/TimelineView';
import { ListView } from '../components/views/ListView';
import { FAB } from '../components/common/FAB';
import { FieldEditorModal } from '../components/field/FieldEditorModal';
import { colors, shadow, spacing, typography } from '../components/common/theme';
import type { FieldType, Field } from '../types';

interface Props {
  table: Table;
  base: Base;
  onBack: () => void;
}

export function TableScreen({ table, base, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const {
    fields, views, records, isLoading,
    loadFields, loadViews, loadRecords,
    createView, deleteView, updateView, createField,
    activeViewId, setActiveView,
    getViewState, setViewFilters, setViewSorts, setViewHiddenFields, setViewSearch,
    getFilteredSortedRecords, createRecord,
  } = useAppStore();

  const [showFieldEditor, setShowFieldEditor] = React.useState(false);

  const tableFields = fields[table.id] ?? [];
  const tableViews = views[table.id] ?? [];

  // Active view
  const activeView = tableViews.find((v) => v.id === activeViewId) ?? tableViews[0];

  useEffect(() => {
    loadFields(table.id);
    loadViews(table.id);
    loadRecords(table.id);
  }, [table.id]);

  useEffect(() => {
    if (tableViews.length > 0 && !activeViewId) {
      const defaultView = tableViews.find((v) => v.isDefault) ?? tableViews[0];
      setActiveView(defaultView.id);
    }
  }, [tableViews.length]);

  // Ephemeral view state
  const vs = activeView ? getViewState(activeView.id) : { filters: [], sorts: [], groups: [], hiddenFields: [], searchQuery: '' };

  // Computed records
  const filteredRecords = useMemo(() => {
    if (!activeView) return records[table.id] ?? [];
    return getFilteredSortedRecords(table.id, activeView.id);
  }, [records[table.id], vs.filters, vs.sorts, vs.searchQuery, activeView?.id]);

  if (!activeView || tableFields.length === 0) {
    return (
      <View style={[styles.loading, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const handleCreateView = async (type: AppView['type'], name: string) => {
    const view = await createView(table.id, name, type);
    setActiveView(view.id);
  };

  const handleAddField = async (name: string, type: FieldType, meta: Field['meta']) => {
    await createField(table.id, name, type, meta);
  };

  // Show FAB only for non-form views
  const showFAB = activeView.type !== 'form' && activeView.type !== 'calendar' && activeView.type !== 'timeline';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerBase} numberOfLines={1}>{base.name}</Text>
          <Text style={styles.headerTable} numberOfLines={1}>{table.name}</Text>
        </View>
        <TouchableOpacity onPress={() => setShowFieldEditor(true)} style={styles.headerBtn}>
          <Ionicons name="add-circle-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* View toolbar */}
      <ViewToolbar
        views={tableViews}
        activeView={activeView}
        fields={tableFields}
        filters={vs.filters}
        sorts={vs.sorts}
        hiddenFields={vs.hiddenFields}
        searchQuery={vs.searchQuery}
        onViewChange={(v) => setActiveView(v.id)}
        onFiltersChange={(f) => setViewFilters(activeView.id, f)}
        onSortsChange={(s) => setViewSorts(activeView.id, s)}
        onHiddenFieldsChange={(h) => setViewHiddenFields(activeView.id, h)}
        onSearchChange={(q) => setViewSearch(activeView.id, q)}
        onCreateView={handleCreateView}
        onDeleteView={(id) => deleteView(id)}
        onRenameView={(id, name) => updateView(id, { name })}
        onAddField={() => setShowFieldEditor(true)}
      />

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <Text style={styles.statsText}>
          {filteredRecords.length}개 레코드
          {vs.filters.length > 0 && ` (필터됨)`}
        </Text>
      </View>

      {/* View content */}
      <View style={styles.viewContent}>
        {activeView.type === 'grid' && (
          <GridView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'kanban' && (
          <KanbanView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'gallery' && (
          <GalleryView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'form' && (
          <FormView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'calendar' && (
          <CalendarView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'timeline' && (
          <TimelineView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
        {activeView.type === 'list' && (
          <ListView
            tableId={table.id}
            view={activeView}
            fields={tableFields}
            records={filteredRecords}
            hiddenFields={vs.hiddenFields}
          />
        )}
      </View>

      {/* FAB */}
      {showFAB && (
        <FAB
          onPress={() => createRecord(table.id)}
          icon="add"
          color={base.color ?? colors.primary}
        />
      )}

      {/* Field editor */}
      <FieldEditorModal
        visible={showFieldEditor}
        field={null}
        tableId={table.id}
        onClose={() => setShowFieldEditor(false)}
        onSave={handleAddField}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    ...shadow.sm,
  },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1 },
  headerBase: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    fontWeight: typography.medium,
  },
  headerTable: {
    fontSize: typography.lg,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  headerBtn: { padding: 6 },
  statsBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    backgroundColor: colors.background,
  },
  statsText: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    fontWeight: typography.medium,
  },
  viewContent: { flex: 1 },
});
