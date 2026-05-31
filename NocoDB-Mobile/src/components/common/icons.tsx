import React from 'react';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { FieldType, ViewType } from '../../types';
import { colors } from './theme';

// ── Generic icon wrapper ──────────────────────────────────────────────────────

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  library?: 'ionicons' | 'material' | 'community';
}

export function Icon({ name, size = 20, color = colors.textSecondary, library = 'ionicons' }: IconProps) {
  if (library === 'material') {
    return <MaterialIcons name={name as any} size={size} color={color} />;
  }
  if (library === 'community') {
    return <MaterialCommunityIcons name={name as any} size={size} color={color} />;
  }
  return <Ionicons name={name as any} size={size} color={color} />;
}

// ── Field type → icon + color ─────────────────────────────────────────────────

const FIELD_ICON_MAP: Record<FieldType, { icon: string; lib: 'ionicons' | 'material' | 'community'; color: string }> = {
  text:               { icon: 'text',                lib: 'ionicons',   color: '#6366F1' },
  long_text:          { icon: 'document-text',        lib: 'ionicons',   color: '#6366F1' },
  number:             { icon: 'calculator',            lib: 'ionicons',   color: '#F59E0B' },
  decimal:            { icon: 'calculator-outline',    lib: 'ionicons',   color: '#F59E0B' },
  currency:           { icon: 'cash',                  lib: 'ionicons',   color: '#10B981' },
  percent:            { icon: 'percent',               lib: 'material',   color: '#F59E0B' },
  rating:             { icon: 'star',                  lib: 'ionicons',   color: '#F97316' },
  date:               { icon: 'calendar',              lib: 'ionicons',   color: '#10B981' },
  datetime:           { icon: 'calendar-outline',      lib: 'ionicons',   color: '#10B981' },
  time:               { icon: 'time',                  lib: 'ionicons',   color: '#10B981' },
  duration:           { icon: 'timer',                 lib: 'ionicons',   color: '#10B981' },
  checkbox:           { icon: 'checkbox',              lib: 'ionicons',   color: '#3B82F6' },
  select:             { icon: 'chevron-down-circle',   lib: 'ionicons',   color: '#8B5CF6' },
  multi_select:       { icon: 'list',                  lib: 'ionicons',   color: '#8B5CF6' },
  url:                { icon: 'link',                  lib: 'ionicons',   color: '#06B6D4' },
  email:              { icon: 'mail',                  lib: 'ionicons',   color: '#06B6D4' },
  phone:              { icon: 'call',                  lib: 'ionicons',   color: '#06B6D4' },
  attachment:         { icon: 'attach',                lib: 'ionicons',   color: '#EC4899' },
  formula:            { icon: 'function',              lib: 'material',   color: '#EF4444' },
  lookup:             { icon: 'search',                lib: 'ionicons',   color: '#0891B2' },
  rollup:             { icon: 'analytics',             lib: 'ionicons',   color: '#0891B2' },
  link:               { icon: 'arrow-forward-circle',  lib: 'ionicons',   color: '#06B6D4' },
  barcode:            { icon: 'barcode',               lib: 'ionicons',   color: '#374151' },
  geo:                { icon: 'location',              lib: 'ionicons',   color: '#EF4444' },
  created_time:       { icon: 'time-outline',          lib: 'ionicons',   color: '#9CA3AF' },
  last_modified_time: { icon: 'create-outline',        lib: 'ionicons',   color: '#9CA3AF' },
  created_by:         { icon: 'person-add',            lib: 'ionicons',   color: '#9CA3AF' },
  auto_number:        { icon: 'code-working',          lib: 'ionicons',   color: '#9CA3AF' },
};

interface FieldTypeIconProps {
  type: FieldType;
  size?: number;
  color?: string;
}

export function FieldTypeIcon({ type, size = 16, color }: FieldTypeIconProps) {
  const cfg = FIELD_ICON_MAP[type] ?? { icon: 'help-circle', lib: 'ionicons', color: '#9CA3AF' };
  return <Icon name={cfg.icon} size={size} color={color ?? cfg.color} library={cfg.lib} />;
}

export function fieldTypeColor(type: FieldType): string {
  return FIELD_ICON_MAP[type]?.color ?? '#9CA3AF';
}

// ── View type → icon + color ──────────────────────────────────────────────────

const VIEW_ICON_MAP: Record<ViewType, { icon: string; lib: 'ionicons' | 'material' | 'community'; color: string; label: string }> = {
  grid:     { icon: 'grid',          lib: 'ionicons',   color: '#166534', label: '그리드' },
  kanban:   { icon: 'albums',        lib: 'ionicons',   color: '#7C3AED', label: '칸반' },
  gallery:  { icon: 'images',        lib: 'ionicons',   color: '#9333EA', label: '갤러리' },
  form:     { icon: 'document-text', lib: 'ionicons',   color: '#2563EB', label: '폼' },
  calendar: { icon: 'calendar',      lib: 'ionicons',   color: '#DC2626', label: '캘린더' },
  timeline: { icon: 'git-branch',    lib: 'ionicons',   color: '#0891B2', label: '타임라인' },
  list:     { icon: 'list',          lib: 'ionicons',   color: '#4B5563', label: '리스트' },
};

interface ViewTypeIconProps {
  type: ViewType;
  size?: number;
  color?: string;
}

export function ViewTypeIcon({ type, size = 16, color }: ViewTypeIconProps) {
  const cfg = VIEW_ICON_MAP[type] ?? { icon: 'apps', lib: 'ionicons', color: '#9CA3AF' };
  return <Icon name={cfg.icon} size={size} color={color ?? cfg.color} library={cfg.lib} />;
}

export function viewTypeColor(type: ViewType): string {
  return VIEW_ICON_MAP[type]?.color ?? '#9CA3AF';
}

export function viewTypeLabel(type: ViewType): string {
  return VIEW_ICON_MAP[type]?.label ?? type;
}

export const VIEW_TYPES: ViewType[] = ['grid', 'kanban', 'gallery', 'form', 'calendar', 'timeline', 'list'];

export const FIELD_TYPES: { type: FieldType; label: string }[] = [
  { type: 'text',               label: '텍스트' },
  { type: 'long_text',          label: '긴 텍스트' },
  { type: 'number',             label: '숫자' },
  { type: 'decimal',            label: '소수' },
  { type: 'currency',           label: '통화' },
  { type: 'percent',            label: '퍼센트' },
  { type: 'rating',             label: '평점' },
  { type: 'date',               label: '날짜' },
  { type: 'datetime',           label: '날짜+시간' },
  { type: 'duration',           label: '기간' },
  { type: 'checkbox',           label: '체크박스' },
  { type: 'select',             label: '단일 선택' },
  { type: 'multi_select',       label: '다중 선택' },
  { type: 'url',                label: 'URL' },
  { type: 'email',              label: '이메일' },
  { type: 'phone',              label: '전화번호' },
  { type: 'attachment',         label: '첨부파일' },
  { type: 'formula',            label: '수식' },
  { type: 'lookup',             label: 'Lookup' },
  { type: 'rollup',             label: 'Rollup' },
  { type: 'link',               label: '링크된 레코드' },
  { type: 'barcode',            label: '바코드' },
  { type: 'created_time',       label: '생성 시간' },
  { type: 'last_modified_time', label: '수정 시간' },
  { type: 'auto_number',        label: '자동 번호' },
];
