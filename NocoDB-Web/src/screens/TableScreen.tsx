import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { Table, Base, View, Field, AppRecord } from '../types';
import { GridView } from '../components/grid/GridView';
import { KanbanView } from '../components/kanban/KanbanView';
import { GalleryView } from '../components/gallery/GalleryView';
import { RecordForm } from '../components/form/RecordForm';
import { HistoryPanel } from '../components/common/HistoryPanel';

const FIELD_TYPES: { type: Field['type']; label: string; icon: string }[] = [
  { type: 'text', label: '텍스트', icon: 'T' }, { type: 'number', label: '숫자', icon: '#' },
  { type: 'date', label: '날짜', icon: '📅' }, { type: 'checkbox', label: '체크박스', icon: '☑' },
  { type: 'select', label: '단일 선택', icon: '▾' }, { type: 'multi_select', label: '다중 선택', icon: '☰' },
  { type: 'long_text', label: '긴 텍스트', icon: '≡' }, { type: 'url', label: 'URL', icon: '🔗' },
  { type: 'email', label: '이메일', icon: '✉' }, { type: 'phone', label: '전화번호', icon: '📞' },
  { type: 'currency', label: '통화', icon: '₩' }, { type: 'rating', label: '평점', icon: '★' },
  { type: 'attachment', label: '사진/파일 첨부', icon: '📎' },
];

interface Props { table: Table; base: Base; onBack: () => void; }

export function TableScreen({ table, base, onBack }: Props) {
  const {
    fields, views, records, loadTableData,
    createRecord, updateRecord, deleteRecord,
    createField, updateField, deleteField, createView, activeViewId, setActiveView,
    fieldChangeCounts, cellLastChanged, refreshAudit,
  } = useAppStore();

  const [showViewMenu, setShowViewMenu] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<Field['type']>('text');
  const [editingRecord, setEditingRecord] = useState<AppRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formGroupValue, setFormGroupValue] = useState<string | undefined>();
  const [showGlobalHistory, setShowGlobalHistory] = useState(false);

  const tableFields = fields[table.id] ?? [];
  const tableViews = views[table.id] ?? [];
  const tableRecords = records[table.id] ?? [];
  const tableFieldCounts = fieldChangeCounts[table.id] ?? {};
  const tableCellChanged = cellLastChanged[table.id] ?? {};
  const totalChanges = Object.values(tableFieldCounts).reduce((s, c) => s + c, 0);

  const activeView = tableViews.find(v => v.id === activeViewId) ?? tableViews[0];

  useEffect(() => { loadTableData(table.id); }, [table.id]);

  useEffect(() => {
    if (tableViews.length > 0 && !activeViewId) {
      const def = tableViews.find(v => v.isDefault) ?? tableViews[0];
      setActiveView(def.id);
    }
  }, [tableViews.length]);

  // 뷰 메뉴 외부 클릭 닫기
  useEffect(() => {
    const close = () => setShowViewMenu(false);
    if (showViewMenu) document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [showViewMenu]);

  const openAddRecord = useCallback((groupVal?: string) => {
    setFormGroupValue(groupVal);
    setEditingRecord(null);
    setShowForm(true);
  }, []);

  const openEditRecord = useCallback((record: AppRecord) => {
    setEditingRecord(record);
    setFormGroupValue(undefined);
    setShowForm(true);
  }, []);

  const handleFormSubmit = useCallback((data: Record<string, unknown>) => {
    if (editingRecord) {
      updateRecord(editingRecord.id, table.id, data);
    } else {
      const gf = activeView?.meta?.groupByFieldId;
      createRecord(table.id, gf && formGroupValue ? { ...data, [gf]: formGroupValue } : data);
    }
    setShowForm(false);
  }, [editingRecord, table.id, activeView, formGroupValue]);

  const handleAddField = () => {
    if (!newFieldName.trim()) return;
    createField(table.id, newFieldName.trim(), newFieldType);
    setShowAddField(false);
    setNewFieldName('');
    setNewFieldType('text');
  };

  const addView = (type: View['type']) => {
    const names: Record<string, string> = { grid: '그리드 뷰', kanban: '칸반 뷰', gallery: '갤러리 뷰', form: '폼 뷰' };
    createView(table.id, names[type], type);
    setShowViewMenu(false);
  };

  const viewIcon = (type: string) => ({ grid: '⊞', kanban: '⊟', gallery: '⊡', form: '≣' }[type] ?? '⊞');
  const viewLabel = (type: string) => ({ grid: '그리드', kanban: '칸반', gallery: '갤러리', form: '폼' }[type] ?? '뷰');

  return (
    <div className="flex-col" style={{ height: '100%', overflow: 'hidden' }}>
      {/* ── Topbar ── */}
      <div className="topbar" style={{ borderBottom: `2px solid ${base.color ?? 'var(--primary)'}` }}>
        <button className="icon-btn" onClick={onBack} title="뒤로" style={{ fontSize: 18 }}>←</button>
        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
        <span style={{ fontSize: 15, fontWeight: 700 }}>{table.name}</span>

        {/* 뷰 탭 */}
        <div className="flex items-center gap-1" style={{ marginLeft: 8, borderLeft: '1px solid var(--border)', paddingLeft: 8, flexWrap: 'nowrap', overflow: 'auto' }}>
          {tableViews.map(v => (
            <button key={v.id} onClick={() => setActiveView(v.id)}
              style={{ padding: '4px 10px', borderRadius: 'var(--radius-md)', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', background: v.id === activeViewId ? `${base.color ?? 'var(--primary)'}18` : 'transparent', color: v.id === activeViewId ? (base.color ?? 'var(--primary)') : 'var(--text-secondary)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
              {viewIcon(v.type)} {v.name}
            </button>
          ))}
          <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowViewMenu(v => !v)}>+ 뷰 추가</button>
            {showViewMenu && (
              <div style={{ position: 'absolute', top: '100%', left: 0, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)', padding: 6, zIndex: 50, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 120 }}>
                {(['grid', 'kanban', 'gallery'] as View['type'][]).map(t => (
                  <button key={t} onClick={() => addView(t)}
                    className="flex items-center gap-2"
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 13, background: 'none', border: 'none', color: 'var(--text)', whiteSpace: 'nowrap' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-variant)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    {viewIcon(t)} {viewLabel(t)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ flex: 1 }} />

        {/* 전체 이력 버튼 */}
        <button
          className="btn btn-outline btn-sm"
          onClick={() => setShowGlobalHistory(true)}
          title="전체 변경 이력"
          style={{ display: 'flex', alignItems: 'center', gap: 5, position: 'relative' }}
        >
          <span>🕐</span>
          <span>이력</span>
          {totalChanges > 0 && (
            <span style={{ background: 'var(--primary)', color: 'white', borderRadius: 'var(--radius-round)', padding: '1px 6px', fontSize: 10, fontWeight: 700, minWidth: 18, textAlign: 'center' }}>
              {totalChanges > 99 ? '99+' : totalChanges}
            </span>
          )}
        </button>

        <button className="btn btn-outline btn-sm" onClick={() => setShowAddField(true)}>+ 필드</button>
        <button className="btn btn-primary btn-sm" onClick={() => openAddRecord()}>+ 레코드</button>
      </div>

      {/* ── 뷰 콘텐츠 ── */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative', display: 'flex' }}>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {activeView?.type === 'grid' && (
            <GridView
              fields={tableFields} hiddenFields={new Set()} records={tableRecords}
              onRowExpand={openEditRecord} onAddRow={() => openAddRecord()}
              onAddField={() => setShowAddField(true)} onDeleteRow={id => deleteRecord(id, table.id)}
              onUpdateField={(id, updates) => updateField(id, table.id, updates)}
              onDeleteField={id => deleteField(id, table.id)}
              onCellSave={(recordId, tid, data) => updateRecord(recordId, tid, data)}
              tableId={table.id} tableName={table.name}
              fieldChangeCounts={tableFieldCounts} cellLastChanged={tableCellChanged}
            />
          )}
          {activeView?.type === 'kanban' && (
            <KanbanView
              fields={tableFields} records={tableRecords}
              groupByFieldId={activeView.meta.groupByFieldId ?? tableFields.find(f => f.type === 'select')?.id ?? ''}
              onCardClick={openEditRecord} onAddCard={openAddRecord}
            />
          )}
          {activeView?.type === 'gallery' && (
            <GalleryView
              fields={tableFields} records={tableRecords}
              onCardClick={openEditRecord} onAddCard={() => openAddRecord()}
            />
          )}
        </div>
      </div>

      {/* ── 전체 이력 패널 ── */}
      {showGlobalHistory && (
        <HistoryPanel
          mode={{ type: 'table', tableId: table.id, tableName: table.name }}
          fields={tableFields}
          onClose={() => setShowGlobalHistory(false)}
          onClearAll={() => refreshAudit(table.id)}
        />
      )}

      {/* ── 레코드 폼 모달 ── */}
      {showForm && (
        <RecordForm
          fields={tableFields} initialData={editingRecord?.data ?? {}}
          onSubmit={handleFormSubmit} onClose={() => setShowForm(false)}
          isEditing={!!editingRecord}
        />
      )}

      {/* ── 필드 추가 모달 ── */}
      {showAddField && (
        <div className="modal-overlay center" onClick={e => e.target === e.currentTarget && setShowAddField(false)}>
          <div className="modal center-modal" style={{ maxWidth: 420, borderRadius: 'var(--radius-xl)', margin: 'auto' }}>
            <div className="flex items-center justify-between">
              <h3 style={{ fontWeight: 700 }}>필드 추가</h3>
              <button className="icon-btn" onClick={() => setShowAddField(false)}>×</button>
            </div>
            <input className="form-input" value={newFieldName} onChange={e => setNewFieldName(e.target.value)}
              placeholder="필드 이름" autoFocus onKeyDown={e => e.key === 'Enter' && handleAddField()} />
            <div>
              <div className="text-sm font-semibold text-secondary" style={{ marginBottom: 8 }}>필드 타입</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {FIELD_TYPES.map(ft => (
                  <button key={ft.type} onClick={() => setNewFieldType(ft.type)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 'var(--radius-md)', border: `1.5px solid ${newFieldType === ft.type ? 'var(--primary)' : 'var(--border)'}`, background: newFieldType === ft.type ? '#6366f110' : 'transparent', cursor: 'pointer', fontSize: 13, fontWeight: newFieldType === ft.type ? 600 : 400, color: newFieldType === ft.type ? 'var(--primary)' : 'var(--text)' }}>
                    <span>{ft.icon}</span> {ft.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowAddField(false)}>취소</button>
              <button className="btn btn-primary" onClick={handleAddField}>추가</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
