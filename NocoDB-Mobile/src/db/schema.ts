import { Platform } from 'react-native';
import { webBases, webTables, webFields, webRecords, webViews } from './storage';
import type { StoredBase, StoredTable, StoredField, StoredRecord, StoredView } from './storage';

const IS_WEB = Platform.OS === 'web';

// ── Native SQLite setup ──────────────────────────────────────────────────────

let db: any;

export async function getDatabase() {
  if (!db) {
    const SQLite = await import('expo-sqlite');
    db = await SQLite.openDatabaseAsync('nocodb.db');
  }
  return db;
}

export async function initDatabase(): Promise<void> {
  if (IS_WEB) return; // web uses localStorage, no init needed

  const database = await getDatabase();
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS bases (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT,
      color TEXT DEFAULT '#4B5563', icon TEXT DEFAULT 'database',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tables (
      id TEXT PRIMARY KEY, base_id TEXT NOT NULL, name TEXT NOT NULL,
      description TEXT, "order" INTEGER NOT NULL DEFAULT 0, icon TEXT, color TEXT,
      FOREIGN KEY (base_id) REFERENCES bases(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS fields (
      id TEXT PRIMARY KEY, table_id TEXT NOT NULL, name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'text', "order" INTEGER NOT NULL DEFAULT 0,
      required INTEGER NOT NULL DEFAULT 0, unique_val INTEGER NOT NULL DEFAULT 0,
      default_value TEXT, meta TEXT NOT NULL DEFAULT '{}',
      is_primary INTEGER NOT NULL DEFAULT 0, width INTEGER DEFAULT 180,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY, table_id TEXT NOT NULL,
      data TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS views (
      id TEXT PRIMARY KEY, table_id TEXT NOT NULL, name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'grid', "order" INTEGER NOT NULL DEFAULT 0,
      meta TEXT NOT NULL DEFAULT '{}', is_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_tables_base_id ON tables(base_id);
    CREATE INDEX IF NOT EXISTS idx_fields_table_id ON fields(table_id);
    CREATE INDEX IF NOT EXISTS idx_records_table_id ON records(table_id);
    CREATE INDEX IF NOT EXISTS idx_views_table_id ON views(table_id);
  `);
}

// ── Demo seed data (platform-agnostic) ──────────────────────────────────────

export async function seedDemoData(): Promise<void> {
  const { v4: uuidv4 } = await import('uuid');
  const now = new Date().toISOString();

  const baseId = uuidv4();
  const tableId1 = uuidv4();

  const titleFieldId = uuidv4();
  const statusFieldId = uuidv4();
  const priorityFieldId = uuidv4();
  const dueDateFieldId = uuidv4();
  const doneFieldId = uuidv4();
  const noteFieldId = uuidv4();

  const base: StoredBase = { id: baseId, name: '샘플 프로젝트', description: 'NocoDB Mobile 데모', color: '#6366F1', icon: 'briefcase', created_at: now, updated_at: now };
  const table1: StoredTable = { id: tableId1, base_id: baseId, name: '작업 목록', order: 0, icon: 'check-square', color: '#6366F1' };

  const fields: StoredField[] = [
    { id: titleFieldId, table_id: tableId1, name: '제목', type: 'text', order: 0, required: 0, unique_val: 0, meta: '{}', is_primary: 1, width: 240 },
    { id: statusFieldId, table_id: tableId1, name: '상태', type: 'select', order: 1, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: '1', label: '할 일', color: '#EF4444' }, { id: '2', label: '진행 중', color: '#F59E0B' }, { id: '3', label: '완료', color: '#10B981' }] }), is_primary: 0, width: 140 },
    { id: priorityFieldId, table_id: tableId1, name: '우선순위', type: 'select', order: 2, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: '1', label: '낮음', color: '#6B7280' }, { id: '2', label: '보통', color: '#3B82F6' }, { id: '3', label: '높음', color: '#EF4444' }] }), is_primary: 0, width: 130 },
    { id: dueDateFieldId, table_id: tableId1, name: '마감일', type: 'date', order: 3, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 130 },
    { id: doneFieldId, table_id: tableId1, name: '완료', type: 'checkbox', order: 4, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 80 },
    { id: noteFieldId, table_id: tableId1, name: '메모', type: 'long_text', order: 5, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 200 },
  ];

  const sampleData = [
    { [titleFieldId]: '모바일 앱 UI 설계', [statusFieldId]: '진행 중', [priorityFieldId]: '높음', [dueDateFieldId]: '2026-06-10', [doneFieldId]: false },
    { [titleFieldId]: 'DB 스키마 정의', [statusFieldId]: '완료', [priorityFieldId]: '높음', [doneFieldId]: true, [noteFieldId]: 'SQLite + localStorage 이중 지원' },
    { [titleFieldId]: 'API 연동 테스트', [statusFieldId]: '할 일', [priorityFieldId]: '보통', [dueDateFieldId]: '2026-06-20' },
    { [titleFieldId]: '사용자 피드백 수집', [statusFieldId]: '할 일', [priorityFieldId]: '낮음' },
    { [titleFieldId]: '릴리즈 준비', [statusFieldId]: '할 일', [priorityFieldId]: '보통', [dueDateFieldId]: '2026-07-01' },
  ];

  const records: StoredRecord[] = sampleData.map((data) => ({ id: uuidv4(), table_id: tableId1, data: JSON.stringify(data), created_at: now, updated_at: now }));

  const views: StoredView[] = [
    { id: uuidv4(), table_id: tableId1, name: '그리드 뷰', type: 'grid', order: 0, meta: '{}', is_default: 1 },
    { id: uuidv4(), table_id: tableId1, name: '칸반 뷰', type: 'kanban', order: 1, meta: JSON.stringify({ groupByFieldId: statusFieldId }), is_default: 0 },
    { id: uuidv4(), table_id: tableId1, name: '갤러리 뷰', type: 'gallery', order: 2, meta: '{}', is_default: 0 },
  ];

  if (IS_WEB) {
    webBases.upsert(base);
    webTables.upsert(table1);
    fields.forEach((f) => webFields.upsert(f));
    records.forEach((r) => webRecords.upsert(r));
    views.forEach((v) => webViews.upsert(v));
    return;
  }

  const database = await getDatabase();
  await database.runAsync(`INSERT OR IGNORE INTO bases VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [base.id, base.name, base.description, base.color, base.icon, base.created_at, base.updated_at]);
  await database.runAsync(`INSERT OR IGNORE INTO tables VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [table1.id, table1.base_id, table1.name, table1.description ?? null, table1.order, table1.icon ?? null, table1.color ?? null]);
  for (const f of fields) {
    await database.runAsync(`INSERT OR IGNORE INTO fields VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [f.id, f.table_id, f.name, f.type, f.order, f.required, f.unique_val, f.default_value ?? null, f.meta, f.is_primary, f.width]);
  }
  for (const r of records) {
    await database.runAsync(`INSERT OR IGNORE INTO records VALUES (?, ?, ?, ?, ?)`,
      [r.id, r.table_id, r.data, r.created_at, r.updated_at]);
  }
  for (const v of views) {
    await database.runAsync(`INSERT OR IGNORE INTO views VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [v.id, v.table_id, v.name, v.type, v.order, v.meta, v.is_default]);
  }
}
