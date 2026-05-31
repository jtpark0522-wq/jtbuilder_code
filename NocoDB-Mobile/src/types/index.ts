export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'datetime'
  | 'checkbox'
  | 'select'
  | 'multi_select'
  | 'url'
  | 'email'
  | 'phone'
  | 'currency'
  | 'percent'
  | 'rating'
  | 'long_text'
  | 'attachment'
  | 'lookup'
  | 'rollup'
  | 'link';

export type ViewType = 'grid' | 'kanban' | 'gallery' | 'form';

export interface SelectOption {
  id: string;
  label: string;
  color: string;
}

export interface FieldMeta {
  options?: SelectOption[];
  linkTableId?: string;
  linkFieldId?: string;
  rollupFunction?: 'sum' | 'avg' | 'count' | 'min' | 'max';
  lookupFieldId?: string;
  currencySymbol?: string;
  maxRating?: number;
  dateFormat?: string;
}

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
}

export interface Record {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Table {
  id: string;
  baseId: string;
  name: string;
  description?: string;
  order: number;
  icon?: string;
  color?: string;
}

export interface Base {
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}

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
  hiddenFields?: string[];
  filters?: Filter[];
  sorts?: Sort[];
  rowHeight?: 'short' | 'medium' | 'tall' | 'extra_tall';
}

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
  | 'is_none_of';

export interface Sort {
  id: string;
  fieldId: string;
  direction: 'asc' | 'desc';
}

export interface FormField {
  fieldId: string;
  label?: string;
  required: boolean;
  helpText?: string;
  order: number;
  visible: boolean;
}
