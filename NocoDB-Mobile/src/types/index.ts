// ── Field Types ──────────────────────────────────────────────────────────────

export type FieldType =
  | 'text'
  | 'long_text'
  | 'number'
  | 'decimal'
  | 'currency'
  | 'percent'
  | 'rating'
  | 'date'
  | 'datetime'
  | 'time'
  | 'duration'
  | 'checkbox'
  | 'select'
  | 'multi_select'
  | 'url'
  | 'email'
  | 'phone'
  | 'attachment'
  | 'formula'
  | 'lookup'
  | 'rollup'
  | 'link'
  | 'barcode'
  | 'geo'
  | 'created_time'
  | 'last_modified_time'
  | 'created_by'
  | 'auto_number';

// ── View Types ───────────────────────────────────────────────────────────────

export type ViewType = 'grid' | 'kanban' | 'gallery' | 'form' | 'calendar' | 'timeline' | 'list';

// ── Automation ───────────────────────────────────────────────────────────────

export type TriggerType = 'record_created' | 'record_updated' | 'record_deleted' | 'scheduled' | 'button';
export type ActionType = 'send_notification' | 'update_record' | 'create_record' | 'webhook' | 'script';

export interface AutomationTrigger {
  type: TriggerType;
  tableId?: string;
  fieldId?: string;
  schedule?: string; // cron expression
}

export interface AutomationAction {
  id: string;
  type: ActionType;
  config: Record<string, unknown>;
}

export interface Automation {
  id: string;
  baseId: string;
  name: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  actions: AutomationAction[];
  runCount: number;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Select Options ────────────────────────────────────────────────────────────

export interface SelectOption {
  id: string;
  label: string;
  color: string;
}

// ── Field Meta ────────────────────────────────────────────────────────────────

export interface FieldMeta {
  options?: SelectOption[];
  linkTableId?: string;
  linkFieldId?: string;
  rollupFunction?: 'sum' | 'avg' | 'count' | 'min' | 'max';
  lookupFieldId?: string;
  currencySymbol?: string;
  maxRating?: number;
  dateFormat?: string;
  timeFormat?: string;
  formulaExpression?: string;
  barcodeFormat?: 'QR' | 'CODE128' | 'EAN13';
  allowMultipleFiles?: boolean;
  precision?: number;
  negative?: boolean;
}

// ── Field ─────────────────────────────────────────────────────────────────────

export interface Field {
  id: string;
  tableId: string;
  name: string;
  type: FieldType;
  order: number;
  required: boolean;
  unique: boolean;
  defaultValue?: string;
  meta: FieldMeta;
  isPrimary: boolean;
  width?: number;
  description?: string;
  hidden?: boolean;
}

// ── Record ────────────────────────────────────────────────────────────────────

export interface AppRecord {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  rowColor?: string;
}

// ── Table ─────────────────────────────────────────────────────────────────────

export interface Table {
  id: string;
  baseId: string;
  name: string;
  description?: string;
  order: number;
  icon?: string;
  color?: string;
}

// ── Base ──────────────────────────────────────────────────────────────────────

export interface Base {
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}

// ── View ──────────────────────────────────────────────────────────────────────

export interface View {
  id: string;
  tableId: string;
  name: string;
  type: ViewType;
  order: number;
  meta: ViewMeta;
  isDefault: boolean;
}

export interface ViewMeta {
  groupByFieldId?: string;
  coverFieldId?: string;
  dateFieldId?: string;      // for calendar / timeline
  endDateFieldId?: string;   // for timeline
  hiddenFields?: string[];
  fieldOrder?: string[];
  fieldWidths?: Record<string, number>;
  filters?: Filter[];
  sorts?: Sort[];
  groups?: Group[];
  rowHeight?: 'short' | 'medium' | 'tall' | 'extra_tall';
  rowColors?: RowColorRule[];
  galleryColumns?: 2 | 3;
  calendarMode?: 'month' | 'week' | 'day';
  timelineUnit?: 'day' | 'week' | 'month';
}

// ── Filter ────────────────────────────────────────────────────────────────────

export interface Filter {
  id: string;
  fieldId: string;
  operator: FilterOperator;
  value?: string;
  conjunction: 'and' | 'or';
}

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'is_empty'
  | 'is_not_empty'
  | 'is_any_of'
  | 'is_none_of'
  | 'is_before'
  | 'is_after'
  | 'is_on_or_before'
  | 'is_on_or_after'
  | 'is_within';

// ── Sort ──────────────────────────────────────────────────────────────────────

export interface Sort {
  id: string;
  fieldId: string;
  direction: 'asc' | 'desc';
}

// ── Group ─────────────────────────────────────────────────────────────────────

export interface Group {
  id: string;
  fieldId: string;
  direction: 'asc' | 'desc';
  collapsed?: boolean;
}

// ── Row Color Rule ────────────────────────────────────────────────────────────

export interface RowColorRule {
  id: string;
  color: string;
  filters: Filter[];
}

// ── Form Field ────────────────────────────────────────────────────────────────

export interface FormField {
  fieldId: string;
  label?: string;
  required: boolean;
  helpText?: string;
  order: number;
  visible: boolean;
}

// ── Attachment ────────────────────────────────────────────────────────────────

export interface Attachment {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  size: number;
  thumbnailUrl?: string;
}

// ── Notification ──────────────────────────────────────────────────────────────

export type NotificationType = 'automation' | 'comment' | 'mention' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  data?: Record<string, unknown>;
}
