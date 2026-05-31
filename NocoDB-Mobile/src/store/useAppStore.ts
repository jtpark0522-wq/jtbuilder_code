import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Base, Table, Field, View } from '../types';
import * as q from '../db/queries';

interface AppState {
  bases: Base[];
  tables: Table[];
  fields: Record<string, Field[]>;
  views: Record<string, View[]>;
  records: Record<string, { id: string; tableId: string; data: Record<string, unknown>; createdAt: string; updatedAt: string }[]>;
  activeBaseId: string | null;
  activeTableId: string | null;
  activeViewId: string | null;
  isLoading: boolean;

  loadBases: () => Promise<void>;
  createBase: (name: string, color?: string) => Promise<Base>;
  updateBase: (id: string, updates: Partial<Base>) => Promise<void>;
  deleteBase: (id: string) => Promise<void>;

  loadTables: (baseId: string) => Promise<void>;
  createTable: (baseId: string, name: string) => Promise<Table>;
  updateTable: (id: string, updates: Partial<Table>) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;

  loadFields: (tableId: string) => Promise<void>;
  createField: (tableId: string, name: string, type: Field['type']) => Promise<Field>;
  updateField: (id: string, updates: Partial<Field>) => Promise<void>;
  deleteField: (id: string) => Promise<void>;

  loadViews: (tableId: string) => Promise<void>;
  createView: (tableId: string, name: string, type: View['type']) => Promise<View>;
  updateView: (id: string, updates: Partial<View>) => Promise<void>;
  deleteView: (id: string) => Promise<void>;

  loadRecords: (tableId: string) => Promise<void>;
  createRecord: (tableId: string, data?: Record<string, unknown>) => Promise<void>;
  updateRecord: (id: string, tableId: string, data: Record<string, unknown>) => Promise<void>;
  deleteRecord: (id: string, tableId: string) => Promise<void>;

  setActiveBase: (id: string | null) => void;
  setActiveTable: (id: string | null) => void;
  setActiveView: (id: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  bases: [],
  tables: [],
  fields: {},
  views: {},
  records: {},
  activeBaseId: null,
  activeTableId: null,
  activeViewId: null,
  isLoading: false,

  loadBases: async () => {
    set({ isLoading: true });
    const bases = await q.getBases();
    set({ bases, isLoading: false });
  },

  createBase: async (name, color = '#6366F1') => {
    const base: Base = { id: uuidv4(), name, color, icon: 'database', createdAt: '', updatedAt: '' };
    const created = await q.createBase(base);
    set((s) => ({ bases: [...s.bases, created] }));
    return created;
  },

  updateBase: async (id, updates) => {
    await q.updateBase(id, updates);
    set((s) => ({ bases: s.bases.map((b) => (b.id === id ? { ...b, ...updates } : b)) }));
  },

  deleteBase: async (id) => {
    await q.deleteBase(id);
    set((s) => ({ bases: s.bases.filter((b) => b.id !== id) }));
  },

  loadTables: async (baseId) => {
    const tables = await q.getTables(baseId);
    set({ tables });
  },

  createTable: async (baseId, name) => {
    const { tables } = get();
    const table: Table = { id: uuidv4(), baseId, name, order: tables.length, icon: 'table', color: '#6366F1' };
    await q.createTable(table);

    const primaryField: Field = {
      id: uuidv4(), tableId: table.id, name: '제목', type: 'text', order: 0,
      required: false, unique: false, meta: {}, isPrimary: true, width: 240,
    };
    await q.createField(primaryField);

    const defaultView: View = {
      id: uuidv4(), tableId: table.id, name: '그리드 뷰', type: 'grid',
      order: 0, meta: {}, isDefault: true,
    };
    await q.createView(defaultView);

    set((s) => ({
      tables: [...s.tables, table],
      fields: { ...s.fields, [table.id]: [primaryField] },
      views: { ...s.views, [table.id]: [defaultView] },
    }));
    return table;
  },

  updateTable: async (id, updates) => {
    await q.updateTable(id, updates);
    set((s) => ({ tables: s.tables.map((t) => (t.id === id ? { ...t, ...updates } : t)) }));
  },

  deleteTable: async (id) => {
    await q.deleteTable(id);
    set((s) => ({ tables: s.tables.filter((t) => t.id !== id) }));
  },

  loadFields: async (tableId) => {
    const fields = await q.getFields(tableId);
    set((s) => ({ fields: { ...s.fields, [tableId]: fields } }));
  },

  createField: async (tableId, name, type) => {
    const existing = get().fields[tableId] ?? [];
    const field: Field = {
      id: uuidv4(), tableId, name, type, order: existing.length,
      required: false, unique: false, meta: {}, isPrimary: false, width: 180,
    };
    await q.createField(field);
    set((s) => ({ fields: { ...s.fields, [tableId]: [...(s.fields[tableId] ?? []), field] } }));
    return field;
  },

  updateField: async (id, updates) => {
    await q.updateField(id, updates);
    set((s) => {
      const newFields = { ...s.fields };
      for (const tid of Object.keys(newFields)) {
        newFields[tid] = newFields[tid].map((f) => (f.id === id ? { ...f, ...updates } : f));
      }
      return { fields: newFields };
    });
  },

  deleteField: async (id) => {
    await q.deleteField(id);
    set((s) => {
      const newFields = { ...s.fields };
      for (const tid of Object.keys(newFields)) {
        newFields[tid] = newFields[tid].filter((f) => f.id !== id);
      }
      return { fields: newFields };
    });
  },

  loadViews: async (tableId) => {
    const views = await q.getViews(tableId);
    set((s) => ({ views: { ...s.views, [tableId]: views } }));
  },

  createView: async (tableId, name, type) => {
    const existing = get().views[tableId] ?? [];
    const view: View = { id: uuidv4(), tableId, name, type, order: existing.length, meta: {}, isDefault: false };
    await q.createView(view);
    set((s) => ({ views: { ...s.views, [tableId]: [...(s.views[tableId] ?? []), view] } }));
    return view;
  },

  updateView: async (id, updates) => {
    await q.updateView(id, updates);
    set((s) => {
      const newViews = { ...s.views };
      for (const tid of Object.keys(newViews)) {
        newViews[tid] = newViews[tid].map((v) => (v.id === id ? { ...v, ...updates } : v));
      }
      return { views: newViews };
    });
  },

  deleteView: async (id) => {
    await q.deleteView(id);
    set((s) => {
      const newViews = { ...s.views };
      for (const tid of Object.keys(newViews)) {
        newViews[tid] = newViews[tid].filter((v) => v.id !== id);
      }
      return { views: newViews };
    });
  },

  loadRecords: async (tableId) => {
    const records = await q.getRecords(tableId);
    set((s) => ({ records: { ...s.records, [tableId]: records } }));
  },

  createRecord: async (tableId, data = {}) => {
    const id = uuidv4();
    await q.createRecord({ id, tableId, data });
    const now = new Date().toISOString();
    set((s) => ({
      records: { ...s.records, [tableId]: [...(s.records[tableId] ?? []), { id, tableId, data, createdAt: now, updatedAt: now }] },
    }));
  },

  updateRecord: async (id, tableId, data) => {
    await q.updateRecord(id, data);
    set((s) => ({
      records: {
        ...s.records,
        [tableId]: (s.records[tableId] ?? []).map((r) => (r.id === id ? { ...r, data, updatedAt: new Date().toISOString() } : r)),
      },
    }));
  },

  deleteRecord: async (id, tableId) => {
    await q.deleteRecord(id);
    set((s) => ({
      records: { ...s.records, [tableId]: (s.records[tableId] ?? []).filter((r) => r.id !== id) },
    }));
  },

  setActiveBase: (id) => set({ activeBaseId: id }),
  setActiveTable: (id) => set({ activeTableId: id }),
  setActiveView: (id) => set({ activeViewId: id }),
}));
