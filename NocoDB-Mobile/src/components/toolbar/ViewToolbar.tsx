import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { View as AppView, Field, Filter, Sort } from '../../types';
import { ViewTypeIcon, viewTypeColor, VIEW_TYPES, viewTypeLabel } from '../common/icons';
import { SearchBar } from '../common/SearchBar';
import { FilterSheet } from './FilterSheet';
import { SortSheet } from './SortSheet';
import { FieldsSheet } from './FieldsSheet';
import { BottomSheet, SheetRow } from '../common/BottomSheet';
import { colors, radius, shadow, spacing, typography } from '../common/theme';

interface Props {
  views: AppView[];
  activeView: AppView;
  fields: Field[];
  filters: Filter[];
  sorts: Sort[];
  hiddenFields: string[];
  searchQuery: string;
  onViewChange: (view: AppView) => void;
  onFiltersChange: (filters: Filter[]) => void;
  onSortsChange: (sorts: Sort[]) => void;
  onHiddenFieldsChange: (hidden: string[]) => void;
  onSearchChange: (q: string) => void;
  onCreateView: (type: AppView['type'], name: string) => void;
  onDeleteView: (id: string) => void;
  onRenameView: (id: string, name: string) => void;
  onAddField?: () => void;
}

export function ViewToolbar({
  views, activeView, fields, filters, sorts, hiddenFields, searchQuery,
  onViewChange, onFiltersChange, onSortsChange, onHiddenFieldsChange,
  onSearchChange, onCreateView, onDeleteView, onAddField,
}: Props) {
  const [showViews, setShowViews] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSorts, setShowSorts] = useState(false);
  const [showFields, setShowFields] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNewView, setShowNewView] = useState(false);

  const filterCount = filters.length;
  const sortCount = sorts.length;
  const hiddenCount = hiddenFields.length;
  const hasSearch = searchQuery.length > 0;

  const activeColor = viewTypeColor(activeView.type);

  return (
    <>
      {/* View selector bar */}
      <View style={styles.viewBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.viewScroll}
        >
          {views.map((view) => {
            const isActive = view.id === activeView.id;
            const color = viewTypeColor(view.type);
            return (
              <TouchableOpacity
                key={view.id}
                style={[styles.viewTab, isActive && { borderBottomColor: color, borderBottomWidth: 2 }]}
                onPress={() => onViewChange(view)}
                activeOpacity={0.7}
              >
                <ViewTypeIcon type={view.type} size={14} color={isActive ? color : colors.textSecondary} />
                <Text style={[styles.viewTabText, isActive && { color, fontWeight: typography.semibold }]}>
                  {view.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.addViewBtn} onPress={() => setShowNewView(true)}>
            <Ionicons name="add" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Tool bar */}
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolScroll}>
          <ToolbarButton
            icon="search"
            label="검색"
            active={hasSearch}
            onPress={() => setShowSearch(true)}
          />
          <ToolbarButton
            icon="filter"
            label="필터"
            count={filterCount}
            active={filterCount > 0}
            onPress={() => setShowFilters(true)}
          />
          <ToolbarButton
            icon="swap-vertical"
            label="정렬"
            count={sortCount}
            active={sortCount > 0}
            onPress={() => setShowSorts(true)}
          />
          <ToolbarButton
            icon="eye-off-outline"
            label="필드"
            count={hiddenCount}
            active={hiddenCount > 0}
            onPress={() => setShowFields(true)}
          />
        </ScrollView>
      </View>

      {/* Search bar (expanded) */}
      {showSearch && (
        <View style={styles.searchBar}>
          <SearchBar
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder="레코드 검색..."
            autoFocus
            onCancel={() => { onSearchChange(''); setShowSearch(false); }}
            showCancel
          />
        </View>
      )}

      {/* Filter sheet */}
      <FilterSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        fields={fields}
        filters={filters}
        onChange={onFiltersChange}
      />

      {/* Sort sheet */}
      <SortSheet
        visible={showSorts}
        onClose={() => setShowSorts(false)}
        fields={fields}
        sorts={sorts}
        onChange={onSortsChange}
      />

      {/* Fields sheet */}
      <FieldsSheet
        visible={showFields}
        onClose={() => setShowFields(false)}
        fields={fields}
        hiddenFields={hiddenFields}
        onChange={onHiddenFieldsChange}
        onAddField={onAddField}
      />

      {/* New view sheet */}
      <BottomSheet visible={showNewView} onClose={() => setShowNewView(false)} title="뷰 추가">
        <View style={{ paddingBottom: 20 }}>
          {VIEW_TYPES.map((type) => (
            <SheetRow
              key={type}
              icon={<ViewTypeIcon type={type} size={18} />}
              label={viewTypeLabel(type)}
              onPress={() => {
                setShowNewView(false);
                onCreateView(type, `${viewTypeLabel(type)} ${views.filter((v) => v.type === type).length + 1}`);
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

function ToolbarButton({
  icon, label, count, active, onPress,
}: {
  icon: string;
  label: string;
  count?: number;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.toolBtn, active && styles.toolBtnActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons name={icon as any} size={14} color={active ? colors.primary : colors.textSecondary} />
      <Text style={[styles.toolBtnText, active && styles.toolBtnTextActive]}>{label}</Text>
      {count != null && count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  viewBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  viewScroll: {
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  viewTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: -StyleSheet.hairlineWidth,
  },
  viewTabText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    fontWeight: typography.medium,
  },
  addViewBtn: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  toolScroll: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    gap: 4,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  toolBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary + '40',
  },
  toolBtnText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
  },
  toolBtnTextActive: {
    color: colors.primary,
    fontWeight: typography.medium,
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 10, color: '#fff', fontWeight: typography.bold },
  searchBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
