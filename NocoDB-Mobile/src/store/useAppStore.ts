import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Base, Table, Field, View, Filter, Sort, Group, AppRecord, Automation, AppNotification } from '../types';
import * as q from '../db/queries';

// ── Active view state (filters/sorts/groups per view) ─────────────────────────

interface ViewState {
  filters: Filter[];
  sorts: Sort[];
  groups: Group[];
  hiddenFields: string[];
  searchQuery: string;
}

interface AppState {
  // Data
  bases: Base[];
  tables: Table[];
  fields: Record<string, Field[]>;
  views: Record<string, View[]>;
  records: Record<string, AppRecord[]>;
  automations: Record<string, Automation[]>;
  notifications: AppNotification[];

  // Active navigation
  activeBaseId: string | null;
  activeTableId: string | null;
  activeViewId: string | null;

  // Per-view ephemeral state
  viewStates: Record<string, ViewState>;

  isLoading: boolean;

  // ── Bases ──────────────────────────────────────────────────────────────────
  loadBases: () => Promise<void>;
  createBase: (name: string, color?: string, icon?: string) => Promise<Base>;
  updateBase: (id: string, updates: Partial<Base>) => Promise<void>;
  deleteBase: (id: string) => Promise<void>;

  // ── Tables ─────────────────────────────────────────────────────────────────
  loadTables: (baseId: string) => Promise<void>;
  createTable: (baseId: string, name: string, icon?: string) => Promise<Table>;
  updateTable: (id: string, updates: Partial<Table>) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;

  // ── Fields ─────────────────────────────────────────────────────────────────
  loadFields: (tableId: string) => Promise<void>;
  createField: (tableId: string, name: string, type: Field['type'], meta?: Field['meta']) => Promise<Field>;
  updateField: (id: string, updates: Partial<Field>) => Promise<void>;
  deleteField: (id: string) => Promise<void>;
  reorderFields: (tableId: string, fieldIds: string[]) => Promise<void>;

  // ── Views ──────────────────────────────────────────────────────────────────
  loadViews: (tableId: string) => Promise<void>;
  createView: (tableId: string, name: string, type: View['type']) => Promise<View>;
  updateView: (id: string, updates: Partial<View>) => Promise<void>;
  deleteView: (id: string) => Promise<void>;

  // ── Records ────────────────────────────────────────────────────────────────
  loadRecords: (tableId: string) => Promise<void>;
  createRecord: (tableId: string, data?: Record<string, unknown>) => Promise<AppRecord>;
  updateRecord: (id: string, tableId: string, data: Record<string, unknown>) => Promise<void>;
  deleteRecord: (id: string, tableId: string) => Promise<void>;
  duplicateRecord: (id: string, tableId: string) => Promise<void>;

  // ── View state (filters/sorts/groups) ────────────────────────────────────
  getViewState: (viewId: string) => ViewState;
  setViewFilters: (viewId: string, filters: Filter[]) => void;
  setViewSorts: (viewId: string, sorts: Sort[]) => void;
  setViewGroups: (viewId: string, groups: Group[]) => void;
  setViewHiddenFields: (viewId: string, hidden: string[]) => void;
  setViewSearch: (viewId: string, query: string) => void;

  // ── Computed records (filtered/sorted) ───────────────────────────────────
  getFilteredSortedRecords: (tableId: string, viewId: string) => AppRecord[];

  // ── Automations ────────────────────────────────────────────────────────────
  loadAutomations: (baseId: string) => Promise<void>;
  createAutomation: (baseId: string, name: string) => Promise<Automation>;
  updateAutomation: (id: string, updates: Partial<Automation>) => Promise<void>;
  deleteAutomation: (id: string, baseId: string) => Promise<void>;

  // ── Notifications ──────────────────────────────────────────────────────────
  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // ── Navigation ─────────────────────────────────────────────────────────────
  setActiveBase: (id: string | null) => void;
  setActiveTable: (id: string | null) => void;
  setActiveView: (id: string | null) => void;
}

const DEFAULT_VIEW_STATE: ViewState = {
  filters: [],
  sorts: [],
  groups: [],
  hiddenFields: [],
  searchQuery: '',
};

export const useAppStore = create<AppState>((set, get) => ({
  bases: [],
  tables: [],
  fields: {},
  views: {},
  records: {},
  automations: {},
  notifications: [],
  activeBaseId: null,
  activeTableId: null,
  activeViewId: null,
  viewStates: {},
  isLoading: false,

  // ── Bases ───────────────────────────────────────────────────────────────────

  loadBases: async () => {
    set({ isLoading: true });
    const bases = await q.getBases();
    set({ bases, isLoading: false });
  },

  createBase: async (name, color = '#6366F1', icon = 'database') => {
    const base: Base = { id: uuidv4(), name, color, icon, createdAt: '', updatedAt: '' };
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

  // ── Tables ──────────────────────────────────────────────────────────────────

  loadTables: async (baseId) => {
    const tables = await q.getTables(baseId);
    set({ tables });
  },

  createTable: async (baseId, name, icon = 'list') => {
    const { tables } = get();
    const table: Table = { id: uuidv4(), baseId, name, order: tables.length, icon, color: '#6366F1' };
    await q.createTable(table);

    const primaryField: Field = {
      id: uuidv4(), tableId: table.id, name: '제목', type: 'text', order: 0,
      required: true, unique: false, meta: {}, isPrimary: true, width: 240,
    };
    const defaultView: View = {
      id: uuidv4(), tableId: table.id, name: '그리드 뷰', type: 'grid',
      order: 0, meta: {}, isDefault: true,
    };

    await q.createField(primaryField);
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

  // ── Fields ──────────────────────────────────────────────────────────────────

  loadFields: async (tableId) => {
    const fields = await q.getFields(tableId);
    set((s) => ({ fields: { ...s.fields, [tableId]: fields } }));
  },

  createField: async (tableId, name, type, meta = {}) => {
    const existing = get().fields[tableId] ?? [];
    const field: Field = {
      id: uuidv4(), tableId, name, type, order: existing.length,
      required: false, unique: false, meta, isPrimary: false, width: 160,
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

  reorderFields: async (tableId, fieldIds) => {
    const fields = get().fields[tableId] ?? [];
    const reordered = fieldIds
      .map((id, index) => {
        const f = fields.find((x) => x.id === id);
        return f ? { ...f, order: index } : null;
      })
      .filter(Boolean) as Field[];

    for (const f of reordered) {
      await q.updateField(f.id, { order: f.order });
    }
    set((s) => ({ fields: { ...s.fields, [tableId]: reordered } }));
  },

  // ── Views ───────────────────────────────────────────────────────────────────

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

  // ── Records ─────────────────────────────────────────────────────────────────

  loadRecords: async (tableId) => {
    const records = await q.getRecords(tableId);
    set((s) => ({ records: { ...s.records, [tableId]: records } }));
  },

  createRecord: async (tableId, data = {}) => {
    const id = uuidv4();
    await q.createRecord({ id, tableId, data });
    const now = new Date().toISOString();
    const record: AppRecord = { id, tableId, data, createdAt: now, updatedAt: now };
    set((s) => ({
      records: { ...s.records, [tableId]: [...(s.records[tableId] ?? []), record] },
    }));
    return record;
  },

  updateRecord: async (id, tableId, data) => {
    await q.updateRecord(id, data);
    set((s) => ({
      records: {
        ...s.records,
        [tableId]: (s.records[tableId] ?? []).map((r) =>
          r.id === id ? { ...r, data, updatedAt: new Date().toISOString() } : r
        ),
      },
    }));
  },

  deleteRecord: async (id, tableId) => {
    await q.deleteRecord(id);
    set((s) => ({
      records: { ...s.records, [tableId]: (s.records[tableId] ?? []).filter((r) => r.id !== id) },
    }));
  },

  duplicateRecord: async (id, tableId) => {
    const records = get().records[tableId] ?? [];
    const original = records.find((r) => r.id === id);
    if (!original) return;
    const newId = uuidv4();
    await q.createRecord({ id: newId, tableId, data: { ...original.data } });
    const now = new Date().toISOString();
    const duped: AppRecord = { id: newId, tableId, data: { ...original.data }, createdAt: now, updatedAt: now };
    set((s) => ({
      records: { ...s.records, [tableId]: [...(s.records[tableId] ?? []), duped] },
    }));
  },

  // ── View state ──────────────────────────────────────────────────────────────

  getViewState: (viewId) => {
    return get().viewStates[viewId] ?? DEFAULT_VIEW_STATE;
  },

  setViewFilters: (viewId, filters) => {
    set((s) => ({
      viewStates: { ...s.viewStates, [viewId]: { ...s.viewStates[viewId] ?? DEFAULT_VIEW_STATE, filters } },
    }));
  },

  setViewSorts: (viewId, sorts) => {
    set((s) => ({
      viewStates: { ...s.viewStates, [viewId]: { ...s.viewStates[viewId] ?? DEFAULT_VIEW_STATE, sorts } },
    }));
  },

  setViewGroups: (viewId, groups) => {
    set((s) => ({
      viewStates: { ...s.viewStates, [viewId]: { ...s.viewStates[viewId] ?? DEFAULT_VIEW_STATE, groups } },
    }));
  },

  setViewHiddenFields: (viewId, hiddenFields) => {
    set((s) => ({
      viewStates: { ...s.viewStates, [viewId]: { ...s.viewStates[viewId] ?? DEFAULT_VIEW_STATE, hiddenFields } },
    }));
  },

  setViewSearch: (viewId, searchQuery) => {
    set((s) => ({
      viewStates: { ...s.viewStates, [viewId]: { ...s.viewStates[viewId] ?? DEFAULT_VIEW_STATE, searchQuery } },
    }));
  },

  // ── Computed records ────────────────────────────────────────────────────────

  getFilteredSortedRecords: (tableId, viewId) => {
    const { records, fields, viewStates } = get();
    const allRecords = records[tableId] ?? [];
    const tableFields = fields[tableId] ?? [];
    const vs = viewStates[viewId] ?? DEFAULT_VIEW_STATE;

    let result = [...allRecords];

    // Search
    if (vs.searchQuery) {
      const q = vs.searchQuery.toLowerCase();
      const primaryField = tableFields.find((f) => f.isPrimary);
      result = result.filter((r) => {
        if (primaryField) {
          const val = String(r.data[primaryField.id] ?? '').toLowerCase();
          if (val.includes(q)) return true;
        }
        return Object.values(r.data).some((v) => String(v ?? '').toLowerCase().includes(q));
      });
    }

    // Filters
    for (const filter of vs.filters) {
      result = result.filter((r) => applyFilter(r, filter, tableFields));
    }

    // Sorts
    for (const sort of [...vs.sorts].reverse()) {
      const field = tableFields.find((f) => f.id === sort.fieldId);
      if (!field) continue;
      result.sort((a, b) => {
        const aVal = a.data[sort.fieldId];
        const bVal = b.data[sort.fieldId];
        const cmp = compareValues(aVal, bVal, field.type);
        return sort.direction === 'asc' ? cmp : -cmp;
      });
    }

    return result;
  },

  // ── Automations ─────────────────────────────────────────────────────────────

  loadAutomations: async (baseId) => {
    // TODO: implement DB queries for automations
    // For now use empty array
    set((s) => ({ automations: { ...s.automations, [baseId]: [] } }));
  },

  createAutomation: async (baseId, name) => {
    const now = new Date().toISOString();
    const automation: Automation = {
      id: uuidv4(),
      baseId,
      name,
      enabled: true,
      trigger: { type: 'record_created' },
      actions: [],
      runCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({
      automations: {
        ...s.automations,
        [baseId]: [...(s.automations[baseId] ?? []), automation],
      },
    }));
    return automation;
  },

  updateAutomation: async (id, updates) => {
    set((s) => {
      const newAutos = { ...s.automations };
      for (const bid of Object.keys(newAutos)) {
        newAutos[bid] = newAutos[bid].map((a) => (a.id === id ? { ...a, ...updates } : a));
      }
      return { automations: newAutos };
    });
  },

  deleteAutomation: async (id, baseId) => {
    set((s) => ({
      automations: {
        ...s.automations,
        [baseId]: (s.automations[baseId] ?? []).filter((a) => a.id !== id),
      },
    }));
  },

  // ── Notifications ────────────────────────────────────────────────────────────

  addNotification: (n) => {
    const notification: AppNotification = {
      ...n,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ notifications: [notification, ...s.notifications] }));
  },

  markNotificationRead: (id) => {
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  clearNotifications: () => set({ notifications: [] }),

  // ── Navigation ───────────────────────────────────────────────────────────────

  setActiveBase: (id) => set({ activeBaseId: id }),
  setActiveTable: (id) => set({ activeTableId: id }),
  setActiveView: (id) => set({ activeViewId: id }),
}));

// ── Filter evaluation ────────────────────────────────────────────────────────

function applyFilter(record: AppRecord, filter: Filter, fields: Field[]): boolean {
  const field = fields.find((f) => f.id === filter.fieldId);
  if (!field) return true;
  const raw = record.data[filter.fieldId];
  const val = raw === null || raw === undefined ? '' : String(raw);
  const fv = filter.value ?? '';

  switch (filter.operator) {
    case 'eq':           return val === fv;
    case 'neq':          return val !== fv;
    case 'contains':     return val.toLowerCase().includes(fv.toLowerCase());
    case 'not_contains': return !val.toLowerCase().includes(fv.toLowerCase());
    case 'starts_with':  return val.toLowerCase().startsWith(fv.toLowerCase());
    case 'ends_with':    return val.toLowerCase().endsWith(fv.toLowerCase());
    case 'is_empty':     return val === '' || raw === null || raw === undefined;
    case 'is_not_empty': return val !== '' && raw !== null && raw !== undefined;
    case 'gt':           return Number(val) > Number(fv);
    case 'gte':          return Number(val) >= Number(fv);
    case 'lt':           return Number(val) < Number(fv);
    case 'lte':          return Number(val) <= Number(fv);
    case 'is_any_of': {
      const targets = fv.split(',').map((s) => s.trim());
      const values = Array.isArray(raw) ? raw : [val];
      return values.some((v) => targets.includes(String(v)));
    }
    case 'is_none_of': {
      const targets = fv.split(',').map((s) => s.trim());
      const values = Array.isArray(raw) ? raw : [val];
      return !values.some((v) => targets.includes(String(v)));
    }
    case 'is_before':        return new Date(val) < new Date(fv);
    case 'is_after':         return new Date(val) > new Date(fv);
    case 'is_on_or_before':  return new Date(val) <= new Date(fv);
    case 'is_on_or_after':   return new Date(val) >= new Date(fv);
    default: return true;
  }
}

function compareValues(a: unknown, b: unknown, fieldType: string): number {
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (['number', 'decimal', 'currency', 'percent', 'rating', 'auto_number'].includes(fieldType)) {
    return Number(a) - Number(b);
  }
  if (['date', 'datetime', 'created_time', 'last_modified_time'].includes(fieldType)) {
    return new Date(String(a)).getTime() - new Date(String(b)).getTime();
  }
  if (fieldType === 'checkbox') {
    return (a ? 1 : 0) - (b ? 1 : 0);
  }
  return String(a).localeCompare(String(b), 'ko');
}
