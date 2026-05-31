import { create } from 'zustand';
import { DB } from './db';
import { addAuditEntry, getFieldChangeCounts, getCellLastChanged } from './audit';
import type { Base, Table, Field, View, AppRecord } from '../types';

// 현재 사용자 (로컬 단일 사용자)
const CURRENT_USER = '나';

/** primary 필드 값을 레코드 제목으로 추출 */
function extractTitle(data: Record<string, unknown>, fields: Field[]): string {
  const pf = fields.find(f => f.isPrimary);
  if (!pf) return '(제목 없음)';
  return String(data[pf.id] ?? '(제목 없음)');
}

interface AppState {
  bases: Base[];
  tables: Table[];
  fields: Record<string, Field[]>;
  views: Record<string, View[]>;
  records: Record<string, AppRecord[]>;
  activeBaseId: string | null;
  activeTableId: string | null;
  activeViewId: string | null;

  // 이력 관련 파생 데이터 (테이블 ID → 맵)
  fieldChangeCounts: Record<string, Record<string, number>>;   // tableId → { fieldId → count }
  cellLastChanged: Record<string, Record<string, string>>;     // tableId → { 'recId:fieldId' → ISO }

  loadBases: () => void;
  createBase: (name: string, color?: string) => Base;
  deleteBase: (id: string) => void;

  loadTables: (baseId: string) => void;
  createTable: (baseId: string, name: string) => Table;
  deleteTable: (id: string) => void;

  loadTableData: (tableId: string) => void;
  createField: (tableId: string, name: string, type: Field['type']) => Field;
  updateField: (id: string, tableId: string, updates: Partial<Pick<Field, 'name' | 'width' | 'type' | 'meta' | 'required'>>) => void;
  deleteField: (id: string, tableId: string) => void;

  createView: (tableId: string, name: string, type: View['type']) => View;
  setActiveView: (id: string) => void;

  createRecord: (tableId: string, data?: Record<string, unknown>) => void;
  updateRecord: (id: string, tableId: string, data: Record<string, unknown>) => void;
  deleteRecord: (id: string, tableId: string) => void;

  setActiveBase: (id: string | null) => void;
  setActiveTable: (id: string | null) => void;

  /** 특정 테이블의 이력 파생 데이터를 새로 고침 */
  refreshAudit: (tableId: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  bases: [], tables: [], fields: {}, views: {}, records: {},
  activeBaseId: null, activeTableId: null, activeViewId: null,
  fieldChangeCounts: {},
  cellLastChanged: {},

  // ── Bases ──────────────────────────────────────────────────────────────────

  loadBases: () => set({ bases: DB.bases.getAll() }),

  createBase: (name, color = '#6366F1') => {
    const now = new Date().toISOString();
    const base: Base = { id: crypto.randomUUID(), name, color, icon: 'Database', createdAt: now, updatedAt: now };
    DB.bases.upsert(base);
    set(s => ({ bases: [...s.bases, base] }));
    return base;
  },

  deleteBase: (id) => {
    DB.bases.delete(id);
    set(s => ({ bases: s.bases.filter(b => b.id !== id) }));
  },

  // ── Tables ─────────────────────────────────────────────────────────────────

  loadTables: (baseId) => set({ tables: DB.tables.getAll(baseId) }),

  createTable: (baseId, name) => {
    const { tables } = get();
    const table: Table = { id: crypto.randomUUID(), baseId, name, order: tables.length, icon: 'Table', color: '#6366F1' };
    DB.tables.upsert(table);

    const primaryField: Field = { id: crypto.randomUUID(), tableId: table.id, name: '제목', type: 'text', order: 0, required: false, meta: {}, isPrimary: true, width: 240 };
    DB.fields.upsert(primaryField);

    const defaultView: View = { id: crypto.randomUUID(), tableId: table.id, name: '그리드 뷰', type: 'grid', order: 0, meta: {}, isDefault: true };
    DB.views.upsert(defaultView);

    set(s => ({
      tables: [...s.tables, table],
      fields: { ...s.fields, [table.id]: [primaryField] },
      views: { ...s.views, [table.id]: [defaultView] },
      records: { ...s.records, [table.id]: [] },
    }));
    return table;
  },

  deleteTable: (id) => {
    DB.tables.delete(id);
    set(s => ({ tables: s.tables.filter(t => t.id !== id) }));
  },

  // ── Fields ─────────────────────────────────────────────────────────────────

  loadTableData: (tableId) => {
    set(s => ({
      fields: { ...s.fields, [tableId]: DB.fields.getAll(tableId) },
      views: { ...s.views, [tableId]: DB.views.getAll(tableId) },
      records: { ...s.records, [tableId]: DB.records.getAll(tableId) },
      fieldChangeCounts: { ...s.fieldChangeCounts, [tableId]: getFieldChangeCounts(tableId) },
      cellLastChanged: { ...s.cellLastChanged, [tableId]: getCellLastChanged(tableId) },
    }));
  },

  createField: (tableId, name, type) => {
    const existing = get().fields[tableId] ?? [];
    const field: Field = { id: crypto.randomUUID(), tableId, name, type, order: existing.length, required: false, meta: {}, isPrimary: false, width: 180 };
    DB.fields.upsert(field);
    set(s => ({ fields: { ...s.fields, [tableId]: [...(s.fields[tableId] ?? []), field] } }));
    return field;
  },

  updateField: (id, tableId, updates) => {
    const all = get().fields[tableId] ?? [];
    const existing = all.find(f => f.id === id);
    if (!existing) return;
    const updated = { ...existing, ...updates };
    DB.fields.upsert(updated);

    // 타입이 바뀐 경우 → 기존 레코드 데이터를 새 타입에 맞게 변환
    if (updates.type && updates.type !== existing.type) {
      const newType = updates.type;
      const currentRecords = DB.records.getAll(tableId);
      for (const rec of currentRecords) {
        const oldVal = rec.data[id];
        if (oldVal === undefined || oldVal === null || oldVal === '') continue;
        let newVal: unknown = null; // 기본: 클리어

        // 변환 가능한 케이스
        if (newType === 'text' || newType === 'long_text' || newType === 'url' || newType === 'email' || newType === 'phone') {
          newVal = String(oldVal);
        } else if (newType === 'number' || newType === 'currency' || newType === 'percent') {
          const n = Number(oldVal);
          newVal = isNaN(n) ? null : n;
        } else if (newType === 'checkbox') {
          newVal = Boolean(oldVal);
        } else if (newType === 'date' || newType === 'datetime') {
          // 날짜 형식이면 유지, 아니면 클리어
          const d = new Date(String(oldVal));
          newVal = isNaN(d.getTime()) ? null : String(oldVal);
        }
        // select, multi_select, rating, attachment → null (클리어)

        const newData = { ...rec.data, [id]: newVal };
        DB.records.upsert({ ...rec, data: newData, updatedAt: new Date().toISOString() });
      }

      // Zustand 레코드 상태도 갱신
      const updatedRecords = DB.records.getAll(tableId);
      set(s => ({
        fields: { ...s.fields, [tableId]: (s.fields[tableId] ?? []).map(f => f.id === id ? updated : f) },
        records: { ...s.records, [tableId]: updatedRecords },
      }));
      return;
    }

    set(s => ({
      fields: { ...s.fields, [tableId]: (s.fields[tableId] ?? []).map(f => f.id === id ? updated : f) },
    }));
  },

  deleteField: (id, tableId) => {
    DB.fields.delete(id);
    set(s => ({ fields: { ...s.fields, [tableId]: (s.fields[tableId] ?? []).filter(f => f.id !== id) } }));
  },

  // ── Views ──────────────────────────────────────────────────────────────────

  createView: (tableId, name, type) => {
    const existing = get().views[tableId] ?? [];
    const view: View = { id: crypto.randomUUID(), tableId, name, type, order: existing.length, meta: {}, isDefault: false };
    DB.views.upsert(view);
    set(s => ({ views: { ...s.views, [tableId]: [...(s.views[tableId] ?? []), view] }, activeViewId: view.id }));
    return view;
  },

  setActiveView: (id) => set({ activeViewId: id }),

  // ── Records (이력 자동 기록) ────────────────────────────────────────────────

  createRecord: (tableId, data = {}) => {
    const now = new Date().toISOString();
    const record: AppRecord = { id: crypto.randomUUID(), tableId, data, createdAt: now, updatedAt: now };
    DB.records.upsert(record);

    const tableFields = get().fields[tableId] ?? [];
    const title = extractTitle(data, tableFields);

    // 레코드 생성 이력
    addAuditEntry({
      tableId, recordId: record.id, recordTitle: title,
      fieldId: null, fieldName: null,
      action: 'create',
      oldValue: null, newValue: title,
      user: CURRENT_USER,
    });

    set(s => ({
      records: { ...s.records, [tableId]: [...(s.records[tableId] ?? []), record] },
      fieldChangeCounts: { ...s.fieldChangeCounts, [tableId]: getFieldChangeCounts(tableId) },
      cellLastChanged: { ...s.cellLastChanged, [tableId]: getCellLastChanged(tableId) },
    }));
  },

  updateRecord: (id, tableId, newData) => {
    const now = new Date().toISOString();
    const all = get().records[tableId] ?? [];
    const existing = all.find(r => r.id === id);
    if (!existing) return;

    const tableFields = get().fields[tableId] ?? [];
    const title = extractTitle(newData, tableFields);

    // 변경된 필드만 이력 기록
    const changedFields = tableFields.filter(f => {
      const oldVal = existing.data[f.id];
      const newVal = newData[f.id];
      return JSON.stringify(oldVal) !== JSON.stringify(newVal);
    });

    changedFields.forEach(f => {
      addAuditEntry({
        tableId, recordId: id, recordTitle: title,
        fieldId: f.id, fieldName: f.name,
        action: 'update',
        oldValue: existing.data[f.id] ?? null,
        newValue: newData[f.id] ?? null,
        user: CURRENT_USER,
      });
    });

    const updated = { ...existing, data: newData, updatedAt: now };
    DB.records.upsert(updated);

    set(s => ({
      records: { ...s.records, [tableId]: (s.records[tableId] ?? []).map(r => r.id === id ? updated : r) },
      fieldChangeCounts: { ...s.fieldChangeCounts, [tableId]: getFieldChangeCounts(tableId) },
      cellLastChanged: { ...s.cellLastChanged, [tableId]: getCellLastChanged(tableId) },
    }));
  },

  deleteRecord: (id, tableId) => {
    const all = get().records[tableId] ?? [];
    const existing = all.find(r => r.id === id);
    const tableFields = get().fields[tableId] ?? [];
    const title = existing ? extractTitle(existing.data, tableFields) : '(삭제됨)';

    addAuditEntry({
      tableId, recordId: id, recordTitle: title,
      fieldId: null, fieldName: null,
      action: 'delete',
      oldValue: title, newValue: null,
      user: CURRENT_USER,
    });

    DB.records.delete(id);
    set(s => ({
      records: { ...s.records, [tableId]: (s.records[tableId] ?? []).filter(r => r.id !== id) },
      fieldChangeCounts: { ...s.fieldChangeCounts, [tableId]: getFieldChangeCounts(tableId) },
      cellLastChanged: { ...s.cellLastChanged, [tableId]: getCellLastChanged(tableId) },
    }));
  },

  refreshAudit: (tableId) => {
    set(s => ({
      fieldChangeCounts: { ...s.fieldChangeCounts, [tableId]: getFieldChangeCounts(tableId) },
      cellLastChanged: { ...s.cellLastChanged, [tableId]: getCellLastChanged(tableId) },
    }));
  },

  setActiveBase: (id) => set({ activeBaseId: id }),
  setActiveTable: (id) => set({ activeTableId: id }),
}));
