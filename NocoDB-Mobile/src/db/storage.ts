import { Platform } from 'react-native';

// Web: localStorage-backed storage
// Native: expo-sqlite (initialized in schema.ts)

export const isWeb = Platform.OS === 'web';

// ── Web storage helpers ──────────────────────────────────────────────────────

function webGet<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as T[];
  } catch {
    return [];
  }
}

function webSet<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

function webUpsert<T extends { id: string }>(key: string, item: T): void {
  const existing = webGet<T>(key);
  const idx = existing.findIndex((x) => x.id === item.id);
  if (idx >= 0) existing[idx] = item;
  else existing.push(item);
  webSet(key, existing);
}

function webDelete(key: string, id: string): void {
  const existing = webGet<{ id: string }>(key);
  webSet(key, existing.filter((x) => x.id !== id));
}

// ── Base ─────────────────────────────────────────────────────────────────────

export interface StoredBase {
  id: string; name: string; description?: string; color?: string; icon?: string; created_at: string; updated_at: string;
}

export const webBases = {
  getAll: (): StoredBase[] => webGet<StoredBase>('noco_bases'),
  upsert: (item: StoredBase) => webUpsert<StoredBase>('noco_bases', item),
  delete: (id: string) => {
    webDelete('noco_bases', id);
    // cascade
    webGet<{ id: string; base_id: string }>('noco_tables')
      .filter((t) => t.base_id === id)
      .forEach((t) => { webTables.delete(t.id); });
  },
};

// ── Table ────────────────────────────────────────────────────────────────────

export interface StoredTable {
  id: string; base_id: string; name: string; description?: string; order: number; icon?: string; color?: string;
}

export const webTables = {
  getAll: (baseId: string): StoredTable[] => webGet<StoredTable>('noco_tables').filter((t) => t.base_id === baseId),
  upsert: (item: StoredTable) => webUpsert<StoredTable>('noco_tables', item),
  delete: (id: string) => {
    webDelete('noco_tables', id);
    webGet<{ id: string; table_id: string }>('noco_fields').filter((f) => f.table_id === id).forEach((f) => webDelete('noco_fields', f.id));
    webGet<{ id: string; table_id: string }>('noco_records').filter((r) => r.table_id === id).forEach((r) => webDelete('noco_records', r.id));
    webGet<{ id: string; table_id: string }>('noco_views').filter((v) => v.table_id === id).forEach((v) => webDelete('noco_views', v.id));
  },
};

// ── Field ────────────────────────────────────────────────────────────────────

export interface StoredField {
  id: string; table_id: string; name: string; type: string; order: number; required: number; unique_val: number; default_value?: string; meta: string; is_primary: number; width: number;
}

export const webFields = {
  getAll: (tableId: string): StoredField[] => webGet<StoredField>('noco_fields').filter((f) => f.table_id === tableId).sort((a, b) => a.order - b.order),
  upsert: (item: StoredField) => webUpsert<StoredField>('noco_fields', item),
  delete: (id: string) => webDelete('noco_fields', id),
};

// ── Record ───────────────────────────────────────────────────────────────────

export interface StoredRecord {
  id: string; table_id: string; data: string; created_at: string; updated_at: string;
}

export const webRecords = {
  getAll: (tableId: string): StoredRecord[] => webGet<StoredRecord>('noco_records').filter((r) => r.table_id === tableId),
  upsert: (item: StoredRecord) => webUpsert<StoredRecord>('noco_records', item),
  delete: (id: string) => webDelete('noco_records', id),
};

// ── View ─────────────────────────────────────────────────────────────────────

export interface StoredView {
  id: string; table_id: string; name: string; type: string; order: number; meta: string; is_default: number;
}

export const webViews = {
  getAll: (tableId: string): StoredView[] => webGet<StoredView>('noco_views').filter((v) => v.table_id === tableId).sort((a, b) => a.order - b.order),
  upsert: (item: StoredView) => webUpsert<StoredView>('noco_views', item),
  delete: (id: string) => webDelete('noco_views', id),
};
