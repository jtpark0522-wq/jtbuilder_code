import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { seedDemoData } from './store/db';
import type { Base, Table, View } from './types';
import { Sidebar } from './components/layout/Sidebar';
import { Toolbar } from './components/layout/Toolbar';
import { GridView } from './components/grid/GridView';
import { MobileApp } from './components/mobile/MobileApp';
import { useIsMobile } from './hooks/useIsMobile';
import { KanbanView } from './components/kanban/KanbanView';
import { GalleryView } from './components/gallery/GalleryView';
import { RecordForm } from './components/form/RecordForm';

const BASE_COLORS = ['#2D7FF9','#20C933','#FF6F2C','#F82B60','#8B46FF','#20D9D2','#FCAB40','#FF9800'];

const VIEW_ICONS: Record<string, string> = { grid:'⊞', kanban:'⊟', gallery:'⊡' };
const VIEW_LABELS: Record<string, string> = { grid:'그리드', kanban:'칸반', gallery:'갤러리' };

export default function App() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileApp />;

  const {
    bases, tables, fields, views, records,
    loadBases, loadTables, loadTableData,
    createBase, createTable, deleteTable,
    createField, updateField, deleteField, createView, setActiveView, activeViewId,
    createRecord, updateRecord, deleteRecord,
    fieldChangeCounts, cellLastChanged,
  } = useAppStore();

  const [activeBase, setActiveBase] = useState<Base | null>(null);
  const [activeTable, setActiveTable] = useState<Table | null>(null);
  const [hiddenFields, setHiddenFields] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<{ id: string; data: Record<string, unknown> } | null>(null);
  const [formGroupVal, setFormGroupVal] = useState<string | undefined>();

  // ── 모달 상태 ──
  const [showCreateBase, setShowCreateBase] = useState(false);
  const [showCreateTable, setShowCreateTable] = useState(false);
  const [showCreateField, setShowCreateField] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(BASE_COLORS[0]);
  const [newFieldType, setNewFieldType] = useState<any>('text');

  useEffect(() => { seedDemoData(); loadBases(); }, []);
  useEffect(() => { if (activeBase) loadTables(activeBase.id); }, [activeBase?.id]);
  useEffect(() => { if (activeTable) loadTableData(activeTable.id); }, [activeTable?.id]);

  // 베이스 선택 후 테이블 로드되면 첫 테이블 자동 선택
  useEffect(() => {
    if (activeBase && tables.length > 0) {
      const baseTables = tables.filter(t => t.baseId === activeBase.id);
      if (baseTables.length > 0 && (!activeTable || activeTable.baseId !== activeBase.id)) {
        handleTableSelect(baseTables[0]);
      }
    }
  }, [tables]);  // eslint-disable-line

  const handleBaseSelect = (b: Base) => {
    setActiveBase(b);
    setActiveTable(null); // 로드 후 useEffect가 자동 선택
  };

  const handleTableSelect = (t: Table) => {
    setActiveTable(t);
    setHiddenFields(new Set());
    setSearchQuery('');
  };

  const tableFields = activeTable ? (fields[activeTable.id] ?? []) : [];
  const tableViews  = activeTable ? (views[activeTable.id]  ?? []) : [];
  const tableRecords = activeTable ? (records[activeTable.id] ?? []) : [];
  const tableFieldCounts = activeTable ? (fieldChangeCounts[activeTable.id] ?? {}) : {};
  const tableCellChanged  = activeTable ? (cellLastChanged[activeTable.id] ?? {}) : {};

  const activeView = tableViews.find(v => v.id === activeViewId) ?? tableViews[0];

  // 검색 필터
  const filteredRecords = searchQuery
    ? tableRecords.filter(r =>
        tableFields.some(f => String(r.data[f.id] ?? '').toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : tableRecords;

  const openAddRecord = (groupVal?: string) => {
    setFormGroupVal(groupVal);
    setEditingRecord(null);
    setShowForm(true);
  };
  const openEditRecord = (record: { id: string; data: Record<string, unknown> }) => {
    setEditingRecord(record);
    setFormGroupVal(undefined);
    setShowForm(true);
  };
  const handleFormSubmit = (data: Record<string, unknown>) => {
    if (!activeTable) return;
    if (editingRecord) {
      updateRecord(editingRecord.id, activeTable.id, data);
    } else {
      const gf = activeView?.meta?.groupByFieldId;
      createRecord(activeTable.id, gf && formGroupVal ? { ...data, [gf]: formGroupVal } : data);
    }
    setShowForm(false);
  };

  const handleAddField = () => {
    if (!newName.trim() || !activeTable) return;
    createField(activeTable.id, newName.trim(), newFieldType);
    setShowCreateField(false);
    setNewName('');
    setNewFieldType('text');
  };

  const handleCreateBase = () => {
    if (!newName.trim()) return;
    const b = createBase(newName.trim(), newColor);
    setShowCreateBase(false);
    setNewName('');
    handleBaseSelect(b);
  };

  const handleCreateTable = () => {
    if (!newName.trim() || !activeBase) return;
    const t = createTable(activeBase.id, newName.trim());
    setShowCreateTable(false);
    setNewName('');
    handleTableSelect(t);
  };

  const handleAddView = (type: View['type']) => {
    if (!activeTable) return;
    const names: Record<string, string> = { grid:'그리드 뷰', kanban:'칸반 뷰', gallery:'갤러리 뷰' };
    createView(activeTable.id, names[type] ?? '새 뷰', type);
  };

  return (
    <div className="app-shell">
      {/* ── 사이드바 ── */}
      <Sidebar
        bases={bases}
        tables={tables}
        views={tableViews}
        activeBase={activeBase}
        activeTable={activeTable}
        activeViewId={activeView?.id ?? null}
        onBaseSelect={b => { handleBaseSelect(b); }}
        onTableSelect={handleTableSelect}
        onViewSelect={id => setActiveView(id)}
        onCreateBase={() => { setNewName(''); setNewColor(BASE_COLORS[0]); setShowCreateBase(true); }}
        onCreateTable={() => { setNewName(''); setShowCreateTable(true); }}
        onCreateView={handleAddView}
        onDeleteTable={id => {
          deleteTable(id);
          if (activeTable?.id === id) {
            // 삭제된 테이블이 현재 테이블이면 → 남은 테이블 중 첫 번째로 이동
            const remaining = tables.filter(t => t.baseId === activeBase?.id && t.id !== id);
            if (remaining.length > 0) handleTableSelect(remaining[0]);
            else setActiveTable(null);
          }
        }}
      />

      {/* ── 메인 ── */}
      <div className="main">
        {/* 상단 바 */}
        <div className="topbar">
          {activeBase && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <span style={{ width: 18, height: 18, borderRadius: 3, background: activeBase.color, display: 'inline-block' }} />
              <span style={{ color: 'var(--text-2)' }}>{activeBase.name}</span>
              {activeTable && (
                <>
                  <span style={{ color: 'var(--border-strong)' }}>›</span>
                  <span style={{ fontWeight: 600 }}>{activeTable.name}</span>
                </>
              )}
            </div>
          )}
          <div style={{ flex: 1 }} />
          {activeTable && (
            <button className="btn btn-primary btn-sm" onClick={() => openAddRecord()}>
              <Plus size={13} /> 레코드 추가
            </button>
          )}
        </div>

        {/* 뷰 탭 */}
        {activeTable && (
          <div style={{ height: 40, background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 2, padding: '0 12px', flexShrink: 0, overflowX: 'auto' }}>
            {tableViews.map(v => (
              <button
                key={v.id}
                className={`view-tab${v.id === activeView?.id ? ' active' : ''}`}
                onClick={() => setActiveView(v.id)}
              >
                <span style={{ fontSize: 13 }}>{VIEW_ICONS[v.type]}</span>
                {v.name}
              </button>
            ))}
            <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />
            {(['grid', 'kanban', 'gallery'] as View['type'][]).map(t => (
              <button key={t}
                className="view-tab"
                style={{ color: 'var(--text-3)', fontSize: 11 }}
                onClick={() => handleAddView(t)}
              >
                <span style={{ color: 'var(--text-3)' }}>+</span> {VIEW_LABELS[t]}
              </button>
            ))}
          </div>
        )}

        {/* 툴바 */}
        {activeTable && activeView?.type === 'grid' && (
          <Toolbar
            fields={tableFields}
            hiddenFields={hiddenFields}
            onToggleField={id => setHiddenFields(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            onAddRecord={() => openAddRecord()}
          />
        )}

        {/* 콘텐츠 */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
          {!activeTable ? (
            <EmptyState
              hasBase={!!activeBase}
              onCreateBase={() => { setNewName(''); setNewColor(BASE_COLORS[0]); setShowCreateBase(true); }}
              onCreateTable={() => { setNewName(''); setShowCreateTable(true); }}
            />
          ) : activeView?.type === 'grid' ? (
            <GridView
              fields={tableFields}
              hiddenFields={hiddenFields}
              records={filteredRecords}
              onRowExpand={openEditRecord}
              onAddRow={openAddRecord}
              onAddField={() => { setNewName(''); setNewFieldType('text'); setShowCreateField(true); }}
              onDeleteRow={id => deleteRecord(id, activeTable.id)}
              onUpdateField={(id, upd) => updateField(id, activeTable.id, upd)}
              onDeleteField={id => deleteField(id, activeTable.id)}
              onCellSave={(recordId, tableId, data) => updateRecord(recordId, tableId, data)}
              tableId={activeTable.id}
              tableName={activeTable.name}
              fieldChangeCounts={tableFieldCounts}
              cellLastChanged={tableCellChanged}
            />
          ) : activeView?.type === 'kanban' ? (
            <KanbanView
              fields={tableFields}
              records={filteredRecords}
              groupByFieldId={activeView.meta.groupByFieldId ?? tableFields.find(f => f.type === 'select')?.id ?? ''}
              onCardClick={openEditRecord}
              onAddCard={openAddRecord}
            />
          ) : activeView?.type === 'gallery' ? (
            <GalleryView
              fields={tableFields}
              records={filteredRecords}
              onCardClick={openEditRecord}
              onAddCard={() => openAddRecord()}
            />
          ) : null}
        </div>
      </div>

      {/* ── 레코드 폼 (슬라이드 패널) ── */}
      {showForm && (
        <RecordForm
          fields={tableFields}
          initialData={editingRecord?.data ?? {}}
          onSubmit={handleFormSubmit}
          onClose={() => setShowForm(false)}
          isEditing={!!editingRecord}
        />
      )}

      {/* ── 베이스 생성 모달 ── */}
      {showCreateBase && (
        <SimpleModal title="새 베이스" onClose={() => setShowCreateBase(false)} onConfirm={handleCreateBase} confirmLabel="만들기">
          <input className="form-input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="베이스 이름" autoFocus onKeyDown={e => e.key === 'Enter' && handleCreateBase()} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>색상</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {BASE_COLORS.map(c => (
                <button key={c} onClick={() => setNewColor(c)}
                  style={{ width: 26, height: 26, borderRadius: '50%', background: c, border: newColor === c ? '3px solid rgba(0,0,0,.25)' : '2px solid transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {newColor === c && <span style={{ color: 'white', fontSize: 12, fontWeight: 700 }}>✓</span>}
                </button>
              ))}
            </div>
          </div>
        </SimpleModal>
      )}

      {/* ── 테이블 생성 모달 ── */}
      {showCreateTable && (
        <SimpleModal title="새 테이블" onClose={() => setShowCreateTable(false)} onConfirm={handleCreateTable} confirmLabel="만들기">
          <input className="form-input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="테이블 이름" autoFocus onKeyDown={e => e.key === 'Enter' && handleCreateTable()} />
        </SimpleModal>
      )}

      {/* ── 필드 추가 모달 ── */}
      {showCreateField && (
        <SimpleModal title="필드 추가" onClose={() => setShowCreateField(false)} onConfirm={handleAddField} confirmLabel="추가">
          <input className="form-input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="필드 이름" autoFocus onKeyDown={e => e.key === 'Enter' && handleAddField()} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>필드 타입</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, maxHeight: 280, overflowY: 'auto' }}>
              {FIELD_TYPE_LIST.map(ft => (
                <button key={ft.type} onClick={() => setNewFieldType(ft.type)}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 'var(--r-md)', border: `1.5px solid ${newFieldType === ft.type ? 'var(--at-blue)' : 'var(--border)'}`, background: newFieldType === ft.type ? 'var(--at-blue-light)' : 'transparent', cursor: 'pointer', fontSize: 12, fontWeight: newFieldType === ft.type ? 600 : 400, color: newFieldType === ft.type ? 'var(--at-blue)' : 'var(--text)', textAlign: 'left' }}>
                  <span>{ft.icon}</span> {ft.label}
                </button>
              ))}
            </div>
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

// ── 빈 상태 ──────────────────────────────────────────────────────────────────
function EmptyState({ hasBase, onCreateBase, onCreateTable }: { hasBase: boolean; onCreateBase: () => void; onCreateTable: () => void; }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, color: 'var(--text-2)', padding: 40 }}>
      <div style={{ fontSize: 56, opacity: 0.3 }}>📋</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>
        {hasBase ? '테이블을 선택하거나 만드세요' : '베이스를 만들어 시작하세요'}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-2)', textAlign: 'center', maxWidth: 320 }}>
        {hasBase ? '사이드바에서 테이블을 선택하거나 + 버튼으로 새 테이블을 추가하세요.' : 'HEY! REI는 데이터를 스프레드시트처럼 관리하는 노코드 데이터베이스입니다.'}
      </div>
      <button className="btn btn-primary" onClick={hasBase ? onCreateTable : onCreateBase}>
        <Plus size={14} />
        {hasBase ? '테이블 추가' : '베이스 만들기'}
      </button>
    </div>
  );
}

// ── 공통 모달 ─────────────────────────────────────────────────────────────────
function SimpleModal({ title, children, onClose, onConfirm, confirmLabel }: {
  title: string; children: React.ReactNode;
  onClose: () => void; onConfirm: () => void; confirmLabel: string;
}) {
  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 380, padding: 20, gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
          <button className="btn-icon" onClick={onClose} style={{ fontSize: 18, color: 'var(--text-2)' }}>×</button>
        </div>
        {children}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          <button className="btn btn-primary" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

const FIELD_TYPE_LIST = [
  { type: 'text',        label: '텍스트',      icon: 'T' },
  { type: 'number',      label: '숫자',         icon: '#' },
  { type: 'date',        label: '날짜',         icon: '📅' },
  { type: 'checkbox',    label: '체크박스',     icon: '☑' },
  { type: 'select',      label: '단일 선택',    icon: '▾' },
  { type: 'multi_select',label: '다중 선택',    icon: '☰' },
  { type: 'long_text',   label: '긴 텍스트',    icon: '≡' },
  { type: 'url',         label: 'URL',           icon: '🔗' },
  { type: 'email',       label: '이메일',        icon: '✉' },
  { type: 'phone',       label: '전화번호',      icon: '📞' },
  { type: 'currency',    label: '통화',          icon: '₩' },
  { type: 'rating',      label: '평점',          icon: '★' },
  { type: 'attachment',  label: '사진/파일 첨부', icon: '📎' },
];
