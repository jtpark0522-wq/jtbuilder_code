import { Platform } from 'react-native';
import type { Base, Table, Field, View, Filter, Sort } from '../types';
import {
  isWeb, webBases, webTables, webFields, webRecords, webViews,
  StoredBase, StoredTable, StoredField, StoredRecord, StoredView,
} from './storage';

const IS_WEB = Platform.OS === 'web';

async function getNativeDB() {
  if (IS_WEB) return null;
  const { getDatabase } = await import('./schema');
  return getDatabase();
}

// ─── Bases ──────────────────────────────────────────────────────────────────

export async function getBases(): Promise<Base[]> {
  if (IS_WEB) return webBases.getAll().map(mapBase);
  const db = await getNativeDB();
  const rows = await db!.getAllAsync<StoredBase>('SELECT * FROM bases ORDER BY created_at ASC');
  return rows.map(mapBase);
}

export async function createBase(base: Omit<Base, 'createdAt' | 'updatedAt'>): Promise<Base> {
  const now = new Date().toISOString();
  const row: StoredBase = { id: base.id, name: base.name, description: base.description, color: base.color ?? '#4B5563', icon: base.icon ?? 'database', created_at: now, updated_at: now };
  if (IS_WEB) { webBases.upsert(row); return mapBase(row); }
  const db = await getNativeDB();
  await db!.runAsync(`INSERT INTO bases (id, name, description, color, icon, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [row.id, row.name, row.description ?? null, row.color, row.icon, now, now]);
  return mapBase(row);
}

export async function updateBase(id: string, updates: Partial<Base>): Promise<void> {
  if (IS_WEB) {
    const all = webBases.getAll();
    const existing = all.find((b) => b.id === id);
    if (existing) webBases.upsert({ ...existing, ...toStoredBase(updates), updated_at: new Date().toISOString() });
    return;
  }
  const db = await getNativeDB();
  const now = new Date().toISOString();
  await db!.runAsync(`UPDATE bases SET name=COALESCE(?,name), description=COALESCE(?,description), color=COALESCE(?,color), icon=COALESCE(?,icon), updated_at=? WHERE id=?`,
    [updates.name ?? null, updates.description ?? null, updates.color ?? null, updates.icon ?? null, now, id]);
}

export async function deleteBase(id: string): Promise<void> {
  if (IS_WEB) { webBases.delete(id); return; }
  const db = await getNativeDB();
  await db!.runAsync('DELETE FROM bases WHERE id = ?', [id]);
}

// ─── Tables ─────────────────────────────────────────────────────────────────

export async function getTables(baseId: string): Promise<Table[]> {
  if (IS_WEB) return webTables.getAll(baseId).map(mapTable);
  const db = await getNativeDB();
  const rows = await db!.getAllAsync<StoredTable>('SELECT * FROM tables WHERE base_id=? ORDER BY "order" ASC', [baseId]);
  return rows.map(mapTable);
}

export async function createTable(table: Table): Promise<Table> {
  const row: StoredTable = { id: table.id, base_id: table.baseId, name: table.name, description: table.description, order: table.order, icon: table.icon, color: table.color };
  if (IS_WEB) { webTables.upsert(row); return table; }
  const db = await getNativeDB();
  await db!.runAsync(`INSERT INTO tables (id, base_id, name, description, "order", icon, color) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [table.id, table.baseId, table.name, table.description ?? null, table.order, table.icon ?? null, table.color ?? null]);
  return table;
}

export async function updateTable(id: string, updates: Partial<Table>): Promise<void> {
  if (IS_WEB) {
    const all = webTables.getAll('').concat(); // get all
    const existing = JSON.parse(localStorage.getItem('noco_tables') ?? '[]').find((t: StoredTable) => t.id === id);
    if (existing) webTables.upsert({ ...existing, ...updates });
    return;
  }
  const db = await getNativeDB();
  await db!.runAsync(`UPDATE tables SET name=COALESCE(?,name), description=COALESCE(?,description), icon=COALESCE(?,icon), color=COALESCE(?,color) WHERE id=?`,
    [updates.name ?? null, updates.description ?? null, updates.icon ?? null, updates.color ?? null, id]);
}

export async function deleteTable(id: string): Promise<void> {
  if (IS_WEB) { webTables.delete(id); return; }
  const db = await getNativeDB();
  await db!.runAsync('DELETE FROM tables WHERE id = ?', [id]);
}

// ─── Fields ─────────────────────────────────────────────────────────────────

export async function getFields(tableId: string): Promise<Field[]> {
  if (IS_WEB) return webFields.getAll(tableId).map(mapField);
  const db = await getNativeDB();
  const rows = await db!.getAllAsync<StoredField>('SELECT * FROM fields WHERE table_id=? ORDER BY "order" ASC', [tableId]);
  return rows.map(mapField);
}

export async function createField(field: Field): Promise<Field> {
  const row: StoredField = { id: field.id, table_id: field.tableId, name: field.name, type: field.type, order: field.order, required: field.required ? 1 : 0, unique_val: field.unique ? 1 : 0, default_value: field.defaultValue, meta: JSON.stringify(field.meta), is_primary: field.isPrimary ? 1 : 0, width: field.width ?? 180 };
  if (IS_WEB) { webFields.upsert(row); return field; }
  const db = await getNativeDB();
  await db!.runAsync(`INSERT INTO fields (id, table_id, name, type, "order", required, unique_val, default_value, meta, is_primary, width) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [field.id, field.tableId, field.name, field.type, field.order, field.required ? 1 : 0, field.unique ? 1 : 0, field.defaultValue ?? null, JSON.stringify(field.meta), field.isPrimary ? 1 : 0, field.width ?? 180]);
  return field;
}

export async function updateField(id: string, updates: Partial<Field>): Promise<void> {
  if (IS_WEB) {
    const all: StoredField[] = JSON.parse(localStorage.getItem('noco_fields') ?? '[]');
    const existing = all.find((f) => f.id === id);
    if (existing) webFields.upsert({ ...existing, name: updates.name ?? existing.name, type: updates.type ?? existing.type, required: updates.required !== undefined ? (updates.required ? 1 : 0) : existing.required, meta: updates.meta ? JSON.stringify(updates.meta) : existing.meta, width: updates.width ?? existing.width });
    return;
  }
  const db = await getNativeDB();
  await db!.runAsync(`UPDATE fields SET name=COALESCE(?,name), type=COALESCE(?,type), required=COALESCE(?,required), meta=COALESCE(?,meta), width=COALESCE(?,width) WHERE id=?`,
    [updates.name ?? null, updates.type ?? null, updates.required !== undefined ? (updates.required ? 1 : 0) : null, updates.meta ? JSON.stringify(updates.meta) : null, updates.width ?? null, id]);
}

export async function deleteField(id: string): Promise<void> {
  if (IS_WEB) { webFields.delete(id); return; }
  const db = await getNativeDB();
  await db!.runAsync('DELETE FROM fields WHERE id = ?', [id]);
}

// ─── Records ────────────────────────────────────────────────────────────────

export interface AppRecord { id: string; tableId: string; data: Record<string, unknown>; createdAt: string; updatedAt: string; }

export async function getRecords(tableId: string): Promise<AppRecord[]> {
  if (IS_WEB) return webRecords.getAll(tableId).map(mapRecord);
  const db = await getNativeDB();
  const rows = await db!.getAllAsync<StoredRecord>('SELECT * FROM records WHERE table_id=? ORDER BY created_at ASC', [tableId]);
  return rows.map(mapRecord);
}

export async function createRecord(record: { id: string; tableId: string; data: Record<string, unknown> }): Promise<void> {
  const now = new Date().toISOString();
  const row: StoredRecord = { id: record.id, table_id: record.tableId, data: JSON.stringify(record.data), created_at: now, updated_at: now };
  if (IS_WEB) { webRecords.upsert(row); return; }
  const db = await getNativeDB();
  await db!.runAsync(`INSERT INTO records (id, table_id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
    [record.id, record.tableId, JSON.stringify(record.data), now, now]);
}

export async function updateRecord(id: string, data: Record<string, unknown>): Promise<void> {
  const now = new Date().toISOString();
  if (IS_WEB) {
    const all: StoredRecord[] = JSON.parse(localStorage.getItem('noco_records') ?? '[]');
    const existing = all.find((r) => r.id === id);
    if (existing) webRecords.upsert({ ...existing, data: JSON.stringify(data), updated_at: now });
    return;
  }
  const db = await getNativeDB();
  await db!.runAsync('UPDATE records SET data=?, updated_at=? WHERE id=?', [JSON.stringify(data), now, id]);
}

export async function deleteRecord(id: string): Promise<void> {
  if (IS_WEB) { webRecords.delete(id); return; }
  const db = await getNativeDB();
  await db!.runAsync('DELETE FROM records WHERE id = ?', [id]);
}

// ─── Views ──────────────────────────────────────────────────────────────────

export async function getViews(tableId: string): Promise<View[]> {
  if (IS_WEB) return webViews.getAll(tableId).map(mapView);
  const db = await getNativeDB();
  const rows = await db!.getAllAsync<StoredView>('SELECT * FROM views WHERE table_id=? ORDER BY "order" ASC', [tableId]);
  return rows.map(mapView);
}

export async function createView(view: View): Promise<View> {
  const row: StoredView = { id: view.id, table_id: view.tableId, name: view.name, type: view.type, order: view.order, meta: JSON.stringify(view.meta), is_default: view.isDefault ? 1 : 0 };
  if (IS_WEB) { webViews.upsert(row); return view; }
  const db = await getNativeDB();
  await db!.runAsync(`INSERT INTO views (id, table_id, name, type, "order", meta, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [view.id, view.tableId, view.name, view.type, view.order, JSON.stringify(view.meta), view.isDefault ? 1 : 0]);
  return view;
}

export async function updateView(id: string, updates: Partial<View>): Promise<void> {
  if (IS_WEB) {
    const all: StoredView[] = JSON.parse(localStorage.getItem('noco_views') ?? '[]');
    const existing = all.find((v) => v.id === id);
    if (existing) webViews.upsert({ ...existing, name: updates.name ?? existing.name, meta: updates.meta ? JSON.stringify(updates.meta) : existing.meta });
    return;
  }
  const db = await getNativeDB();
  await db!.runAsync(`UPDATE views SET name=COALESCE(?,name), meta=COALESCE(?,meta) WHERE id=?`,
    [updates.name ?? null, updates.meta ? JSON.stringify(updates.meta) : null, id]);
}

export async function deleteView(id: string): Promise<void> {
  if (IS_WEB) { webViews.delete(id); return; }
  const db = await getNativeDB();
  await db!.runAsync('DELETE FROM views WHERE id = ?', [id]);
}

// ─── Mappers ────────────────────────────────────────────────────────────────

function mapBase(r: StoredBase): Base {
  return { id: r.id, name: r.name, description: r.description, color: r.color, icon: r.icon, createdAt: r.created_at, updatedAt: r.updated_at };
}
function toStoredBase(b: Partial<Base>): Partial<StoredBase> {
  return { name: b.name, description: b.description, color: b.color, icon: b.icon };
}
function mapTable(r: StoredTable): Table {
  return { id: r.id, baseId: r.base_id, name: r.name, description: r.description, order: r.order, icon: r.icon, color: r.color };
}
function mapField(r: StoredField): Field {
  return { id: r.id, tableId: r.table_id, name: r.name, type: r.type as Field['type'], order: r.order, required: !!r.required, unique: !!r.unique_val, defaultValue: r.default_value, meta: JSON.parse(r.meta ?? '{}'), isPrimary: !!r.is_primary, width: r.width };
}
function mapRecord(r: StoredRecord): AppRecord {
  return { id: r.id, tableId: r.table_id, data: JSON.parse(r.data), createdAt: r.created_at, updatedAt: r.updated_at };
}
function mapView(r: StoredView): View {
  return { id: r.id, tableId: r.table_id, name: r.name, type: r.type as View['type'], order: r.order, meta: JSON.parse(r.meta ?? '{}'), isDefault: !!r.is_default };
}
