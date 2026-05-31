export type FieldType =
  | 'text' | 'number' | 'date' | 'datetime' | 'checkbox'
  | 'select' | 'multi_select' | 'url' | 'email' | 'phone'
  | 'currency' | 'percent' | 'rating' | 'long_text' | 'attachment';

export type ViewType = 'grid' | 'kanban' | 'gallery' | 'form';

export interface SelectOption { id: string; label: string; color: string; }

export interface FieldMeta {
  options?: SelectOption[];
  maxRating?: number;
  currencySymbol?: string;
}

// 첨부파일 단일 항목
export interface AttachmentFile {
  id: string;          // 고유 식별자
  name: string;        // 원본 파일명
  mimeType: string;    // 'image/png', 'application/pdf' 등
  size: number;        // 바이트
  dataUrl: string;     // base64 data URL (저장 및 표시용)
  uploadedAt: string;  // ISO 타임스탬프
}

export interface Field {
  id: string; tableId: string; name: string; type: FieldType;
  order: number; required: boolean; meta: FieldMeta;
  isPrimary: boolean; width: number;
}

export interface AppRecord {
  id: string; tableId: string;
  data: Record<string, unknown>;
  createdAt: string; updatedAt: string;
}

export interface Table {
  id: string; baseId: string; name: string;
  order: number; icon?: string; color?: string;
}

export interface Base {
  id: string; name: string; color: string;
  icon: string; createdAt: string; updatedAt: string;
}

export interface View {
  id: string; tableId: string; name: string; type: ViewType;
  order: number; meta: ViewMeta; isDefault: boolean;
}

export interface ViewMeta {
  groupByFieldId?: string;
}
