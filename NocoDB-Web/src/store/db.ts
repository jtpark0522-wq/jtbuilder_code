// localStorage-backed persistence

function get<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; }
}
function set<T>(key: string, data: T[]): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    // QuotaExceededError — 용량 초과
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('storage')) {
      alert('⚠️ 저장 공간이 부족합니다.\n이미지 파일이 너무 크거나 저장된 데이터가 많습니다.\n첨부파일 크기를 줄이거나 일부 데이터를 삭제해 주세요.');
    } else {
      console.error('[DB] 저장 오류:', e);
      alert('저장 중 오류가 발생했습니다: ' + msg);
    }
    return false;
  }
}

function upsert<T extends { id: string }>(key: string, item: T) {
  const all = get<T>(key);
  const i = all.findIndex(x => x.id === item.id);
  if (i >= 0) all[i] = item; else all.push(item);
  set(key, all);
}

function remove(key: string, id: string) {
  set(key, get<{id:string}>(key).filter(x => x.id !== id));
}

export const DB = {
  bases: {
    getAll: () => get<any>('noco_bases'),
    upsert: (x: any) => upsert('noco_bases', x),
    delete: (id: string) => {
      remove('noco_bases', id);
      get<any>('noco_tables').filter((t:any) => t.baseId === id).forEach((t:any) => DB.tables.delete(t.id));
    },
  },
  tables: {
    getAll: (baseId: string) => get<any>('noco_tables').filter((t:any) => t.baseId === baseId),
    getAllRaw: () => get<any>('noco_tables'),
    upsert: (x: any) => upsert('noco_tables', x),
    delete: (id: string) => {
      remove('noco_tables', id);
      ['noco_fields','noco_records','noco_views'].forEach(k =>
        set(k, get<any>(k).filter((x:any) => x.tableId !== id))
      );
    },
  },
  fields: {
    getAll: (tableId: string) => get<any>('noco_fields').filter((f:any) => f.tableId === tableId).sort((a:any,b:any) => a.order - b.order),
    upsert: (x: any) => upsert('noco_fields', x),
    delete: (id: string) => remove('noco_fields', id),
  },
  records: {
    getAll: (tableId: string) => get<any>('noco_records').filter((r:any) => r.tableId === tableId),
    upsert: (x: any) => upsert('noco_records', x),
    delete: (id: string) => remove('noco_records', id),
  },
  views: {
    getAll: (tableId: string) => get<any>('noco_views').filter((v:any) => v.tableId === tableId).sort((a:any,b:any) => a.order - b.order),
    upsert: (x: any) => upsert('noco_views', x),
    delete: (id: string) => remove('noco_views', id),
  },
};

export function seedDemoData() {
  if (DB.bases.getAll().length > 0) return;
  const now = new Date().toISOString();
  const bid = crypto.randomUUID();
  const tid = crypto.randomUUID();
  const f1=crypto.randomUUID(), f2=crypto.randomUUID(), f3=crypto.randomUUID(), f4=crypto.randomUUID(), f5=crypto.randomUUID(), f6=crypto.randomUUID();

  DB.bases.upsert({ id: bid, name: '샘플 프로젝트', color: '#6366F1', icon: 'Briefcase', createdAt: now, updatedAt: now });
  DB.tables.upsert({ id: tid, baseId: bid, name: '작업 목록', order: 0, icon: 'CheckSquare', color: '#6366F1' });

  const fields = [
    { id: f1, tableId: tid, name: '제목', type: 'text', order: 0, required: false, meta: {}, isPrimary: true, width: 240 },
    { id: f2, tableId: tid, name: '상태', type: 'select', order: 1, required: false, meta: { options: [{ id:'1', label:'할 일', color:'#EF4444' }, { id:'2', label:'진행 중', color:'#F59E0B' }, { id:'3', label:'완료', color:'#10B981' }] }, isPrimary: false, width: 140 },
    { id: f3, tableId: tid, name: '우선순위', type: 'select', order: 2, required: false, meta: { options: [{ id:'1', label:'낮음', color:'#6B7280' }, { id:'2', label:'보통', color:'#3B82F6' }, { id:'3', label:'높음', color:'#EF4444' }] }, isPrimary: false, width: 130 },
    { id: f4, tableId: tid, name: '마감일', type: 'date', order: 3, required: false, meta: {}, isPrimary: false, width: 130 },
    { id: f5, tableId: tid, name: '완료', type: 'checkbox', order: 4, required: false, meta: {}, isPrimary: false, width: 80 },
    { id: f6, tableId: tid, name: '메모', type: 'long_text', order: 5, required: false, meta: {}, isPrimary: false, width: 200 },
  ];
  fields.forEach(f => DB.fields.upsert(f));

  const rows = [
    { [f1]:'모바일 앱 UI 설계', [f2]:'진행 중', [f3]:'높음', [f4]:'2026-06-10', [f5]: false },
    { [f1]:'DB 스키마 정의', [f2]:'완료', [f3]:'높음', [f5]: true, [f6]:'SQLite + localStorage 이중 지원' },
    { [f1]:'API 연동 테스트', [f2]:'할 일', [f3]:'보통', [f4]:'2026-06-20' },
    { [f1]:'사용자 피드백 수집', [f2]:'할 일', [f3]:'낮음' },
    { [f1]:'릴리즈 준비', [f2]:'할 일', [f3]:'보통', [f4]:'2026-07-01' },
  ];
  rows.forEach(data => DB.records.upsert({ id: crypto.randomUUID(), tableId: tid, data, createdAt: now, updatedAt: now }));

  DB.views.upsert({ id: crypto.randomUUID(), tableId: tid, name: '그리드 뷰', type: 'grid', order: 0, meta: {}, isDefault: true });
  DB.views.upsert({ id: crypto.randomUUID(), tableId: tid, name: '칸반 뷰', type: 'kanban', order: 1, meta: { groupByFieldId: f2 }, isDefault: false });
  DB.views.upsert({ id: crypto.randomUUID(), tableId: tid, name: '갤러리 뷰', type: 'gallery', order: 2, meta: {}, isDefault: false });
}
