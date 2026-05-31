import { Platform } from 'react-native';
import { webBases, webTables, webFields, webRecords, webViews } from './storage';
import type { StoredBase, StoredTable, StoredField, StoredRecord, StoredView } from './storage';

const IS_WEB = Platform.OS === 'web';

let db: any;

export async function getDatabase() {
  if (!db) {
    const SQLite = await import('expo-sqlite');
    db = await SQLite.openDatabaseAsync('nocodb_v2.db');
  }
  return db;
}

export async function initDatabase(): Promise<void> {
  if (IS_WEB) return;

  const database = await getDatabase();
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS bases (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT,
      color TEXT DEFAULT '#6366F1', icon TEXT DEFAULT 'database',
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
      description TEXT, hidden INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY, table_id TEXT NOT NULL,
      data TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      row_color TEXT,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS views (
      id TEXT PRIMARY KEY, table_id TEXT NOT NULL, name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'grid', "order" INTEGER NOT NULL DEFAULT 0,
      meta TEXT NOT NULL DEFAULT '{}', is_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (table_id) REFERENCES tables(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS automations (
      id TEXT PRIMARY KEY, base_id TEXT NOT NULL, name TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      trigger TEXT NOT NULL DEFAULT '{}',
      actions TEXT NOT NULL DEFAULT '[]',
      run_count INTEGER NOT NULL DEFAULT 0,
      last_run_at TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      FOREIGN KEY (base_id) REFERENCES bases(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'system',
      title TEXT NOT NULL, body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      data TEXT DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tables_base_id ON tables(base_id);
    CREATE INDEX IF NOT EXISTS idx_fields_table_id ON fields(table_id);
    CREATE INDEX IF NOT EXISTS idx_records_table_id ON records(table_id);
    CREATE INDEX IF NOT EXISTS idx_views_table_id ON views(table_id);
    CREATE INDEX IF NOT EXISTS idx_automations_base_id ON automations(base_id);
  `);
}

// ── Demo seed data ────────────────────────────────────────────────────────────

export async function seedDemoData(): Promise<void> {
  const { v4: uuidv4 } = await import('uuid');
  const now = new Date().toISOString();

  const baseId = uuidv4();
  const tableId1 = uuidv4();
  const tableId2 = uuidv4();

  // Table 1: 작업 목록
  const titleFieldId = uuidv4();
  const statusFieldId = uuidv4();
  const priorityFieldId = uuidv4();
  const dueDateFieldId = uuidv4();
  const doneFieldId = uuidv4();
  const noteFieldId = uuidv4();
  const assigneeFieldId = uuidv4();
  const tagsFieldId = uuidv4();

  // Table 2: 연락처
  const nameFieldId = uuidv4();
  const emailFieldId = uuidv4();
  const phoneFieldId = uuidv4();
  const companyFieldId = uuidv4();
  const roleFieldId = uuidv4();
  const ratingFieldId = uuidv4();

  const base: StoredBase = {
    id: baseId, name: '샘플 워크스페이스', description: 'NocoDB Mobile 데모',
    color: '#6366F1', icon: 'briefcase', created_at: now, updated_at: now,
  };

  const tables: StoredTable[] = [
    { id: tableId1, base_id: baseId, name: '작업 목록', order: 0, icon: 'checkmark-circle', color: '#6366F1' },
    { id: tableId2, base_id: baseId, name: '연락처', order: 1, icon: 'people', color: '#10B981' },
  ];

  const fields: StoredField[] = [
    // Table 1
    { id: titleFieldId,    table_id: tableId1, name: '제목',     type: 'text',         order: 0, required: 1, unique_val: 0, meta: '{}', is_primary: 1, width: 240 },
    { id: statusFieldId,   table_id: tableId1, name: '상태',     type: 'select',       order: 1, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: 's1', label: '할 일', color: '#6B7280' }, { id: 's2', label: '진행 중', color: '#F59E0B' }, { id: 's3', label: '검토', color: '#3B82F6' }, { id: 's4', label: '완료', color: '#10B981' }, { id: 's5', label: '보류', color: '#EF4444' }] }), is_primary: 0, width: 140 },
    { id: priorityFieldId, table_id: tableId1, name: '우선순위', type: 'select',       order: 2, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: 'p1', label: '낮음', color: '#6B7280' }, { id: 'p2', label: '보통', color: '#3B82F6' }, { id: 'p3', label: '높음', color: '#F59E0B' }, { id: 'p4', label: '긴급', color: '#EF4444' }] }), is_primary: 0, width: 120 },
    { id: dueDateFieldId,  table_id: tableId1, name: '마감일',   type: 'date',         order: 3, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 120 },
    { id: doneFieldId,     table_id: tableId1, name: '완료',     type: 'checkbox',     order: 4, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 80 },
    { id: tagsFieldId,     table_id: tableId1, name: '태그',     type: 'multi_select', order: 5, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: 't1', label: '개발', color: '#3B82F6' }, { id: 't2', label: '디자인', color: '#8B5CF6' }, { id: 't3', label: '기획', color: '#10B981' }, { id: 't4', label: '마케팅', color: '#F97316' }] }), is_primary: 0, width: 160 },
    { id: assigneeFieldId, table_id: tableId1, name: '담당자',   type: 'text',         order: 6, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 120 },
    { id: noteFieldId,     table_id: tableId1, name: '메모',     type: 'long_text',    order: 7, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 200 },
    // Table 2
    { id: nameFieldId,    table_id: tableId2, name: '이름',     type: 'text',   order: 0, required: 1, unique_val: 0, meta: '{}', is_primary: 1, width: 180 },
    { id: emailFieldId,   table_id: tableId2, name: '이메일',   type: 'email',  order: 1, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 200 },
    { id: phoneFieldId,   table_id: tableId2, name: '전화번호', type: 'phone',  order: 2, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 140 },
    { id: companyFieldId, table_id: tableId2, name: '회사',     type: 'text',   order: 3, required: 0, unique_val: 0, meta: '{}', is_primary: 0, width: 160 },
    { id: roleFieldId,    table_id: tableId2, name: '직책',     type: 'select', order: 4, required: 0, unique_val: 0, meta: JSON.stringify({ options: [{ id: 'r1', label: 'CEO', color: '#EF4444' }, { id: 'r2', label: 'CTO', color: '#3B82F6' }, { id: 'r3', label: '개발자', color: '#6366F1' }, { id: 'r4', label: '디자이너', color: '#8B5CF6' }, { id: 'r5', label: '매니저', color: '#10B981' }] }), is_primary: 0, width: 120 },
    { id: ratingFieldId,  table_id: tableId2, name: '평점',     type: 'rating', order: 5, required: 0, unique_val: 0, meta: JSON.stringify({ maxRating: 5 }), is_primary: 0, width: 120 },
  ];

  const tasks = [
    { [titleFieldId]: '모바일 앱 UI 설계', [statusFieldId]: '진행 중', [priorityFieldId]: '높음', [dueDateFieldId]: '2026-06-15', [doneFieldId]: false, [tagsFieldId]: ['디자인', '개발'], [assigneeFieldId]: '김철수' },
    { [titleFieldId]: 'DB 스키마 정의',    [statusFieldId]: '완료',    [priorityFieldId]: '높음', [dueDateFieldId]: '2026-06-05', [doneFieldId]: true,  [tagsFieldId]: ['개발'],           [assigneeFieldId]: '이영희', [noteFieldId]: 'SQLite + localStorage 이중 지원' },
    { [titleFieldId]: 'API 연동 테스트',   [statusFieldId]: '할 일',   [priorityFieldId]: '보통', [dueDateFieldId]: '2026-06-20', [doneFieldId]: false, [tagsFieldId]: ['개발'],           [assigneeFieldId]: '박민준' },
    { [titleFieldId]: '사용자 인터뷰',     [statusFieldId]: '검토',    [priorityFieldId]: '보통', [dueDateFieldId]: '2026-06-18', [doneFieldId]: false, [tagsFieldId]: ['기획', '마케팅'], [assigneeFieldId]: '최지수' },
    { [titleFieldId]: '릴리즈 계획',       [statusFieldId]: '할 일',   [priorityFieldId]: '낮음', [dueDateFieldId]: '2026-07-01', [doneFieldId]: false, [tagsFieldId]: ['기획'] },
    { [titleFieldId]: '버그 수정 #134',    [statusFieldId]: '진행 중', [priorityFieldId]: '긴급', [dueDateFieldId]: '2026-06-10', [doneFieldId]: false, [tagsFieldId]: ['개발'],           [assigneeFieldId]: '김철수' },
    { [titleFieldId]: '디자인 시스템 구축', [statusFieldId]: '할 일', [priorityFieldId]: '높음', [tagsFieldId]: ['디자인'] },
  ];

  const contacts = [
    { [nameFieldId]: '김철수', [emailFieldId]: 'kim@example.com', [phoneFieldId]: '010-1234-5678', [companyFieldId]: 'Tech Corp', [roleFieldId]: '개발자', [ratingFieldId]: 5 },
    { [nameFieldId]: '이영희', [emailFieldId]: 'lee@example.com', [phoneFieldId]: '010-2345-6789', [companyFieldId]: 'Design Co', [roleFieldId]: '디자이너', [ratingFieldId]: 4 },
    { [nameFieldId]: '박민준', [emailFieldId]: 'park@example.com', [phoneFieldId]: '010-3456-7890', [companyFieldId]: 'StartupXYZ', [roleFieldId]: 'CTO', [ratingFieldId]: 5 },
    { [nameFieldId]: '최지수', [emailFieldId]: 'choi@example.com', [companyFieldId]: 'Big Corp', [roleFieldId]: '매니저', [ratingFieldId]: 3 },
    { [nameFieldId]: '정현우', [emailFieldId]: 'jung@example.com', [phoneFieldId]: '010-4567-8901', [companyFieldId]: 'Tech Corp', [roleFieldId]: 'CEO', [ratingFieldId]: 4 },
  ];

  const records: StoredRecord[] = [
    ...tasks.map((data) => ({ id: uuidv4(), table_id: tableId1, data: JSON.stringify(data), created_at: now, updated_at: now })),
    ...contacts.map((data) => ({ id: uuidv4(), table_id: tableId2, data: JSON.stringify(data), created_at: now, updated_at: now })),
  ];

  const views: StoredView[] = [
    { id: uuidv4(), table_id: tableId1, name: '그리드 뷰', type: 'grid',     order: 0, meta: '{}',                                                           is_default: 1 },
    { id: uuidv4(), table_id: tableId1, name: '칸반 뷰',   type: 'kanban',   order: 1, meta: JSON.stringify({ groupByFieldId: statusFieldId }),               is_default: 0 },
    { id: uuidv4(), table_id: tableId1, name: '갤러리 뷰', type: 'gallery',  order: 2, meta: '{}',                                                           is_default: 0 },
    { id: uuidv4(), table_id: tableId1, name: '캘린더 뷰', type: 'calendar', order: 3, meta: JSON.stringify({ dateFieldId: dueDateFieldId }),                 is_default: 0 },
    { id: uuidv4(), table_id: tableId2, name: '그리드 뷰', type: 'grid',     order: 0, meta: '{}',                                                           is_default: 1 },
    { id: uuidv4(), table_id: tableId2, name: '갤러리 뷰', type: 'gallery',  order: 1, meta: '{}',                                                           is_default: 0 },
  ];

  if (IS_WEB) {
    webBases.upsert(base);
    tables.forEach((t) => webTables.upsert(t));
    fields.forEach((f) => webFields.upsert(f));
    records.forEach((r) => webRecords.upsert(r));
    views.forEach((v) => webViews.upsert(v));
    return;
  }

  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR IGNORE INTO bases VALUES (?, ?, ?, ?, ?, ?, ?)',
    [base.id, base.name, base.description, base.color, base.icon, base.created_at, base.updated_at],
  );
  for (const t of tables) {
    await database.runAsync(
      'INSERT OR IGNORE INTO tables VALUES (?, ?, ?, ?, ?, ?, ?)',
      [t.id, t.base_id, t.name, t.description ?? null, t.order, t.icon ?? null, t.color ?? null],
    );
  }
  for (const f of fields) {
    await database.runAsync(
      'INSERT OR IGNORE INTO fields (id, table_id, name, type, "order", required, unique_val, default_value, meta, is_primary, width) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [f.id, f.table_id, f.name, f.type, f.order, f.required, f.unique_val, f.default_value ?? null, f.meta, f.is_primary, f.width],
    );
  }
  for (const r of records) {
    await database.runAsync(
      'INSERT OR IGNORE INTO records (id, table_id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [r.id, r.table_id, r.data, r.created_at, r.updated_at],
    );
  }
  for (const v of views) {
    await database.runAsync(
      'INSERT OR IGNORE INTO views VALUES (?, ?, ?, ?, ?, ?, ?)',
      [v.id, v.table_id, v.name, v.type, v.order, v.meta, v.is_default],
    );
  }
}
