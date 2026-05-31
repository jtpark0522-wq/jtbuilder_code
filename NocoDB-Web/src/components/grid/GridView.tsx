import { useState, useRef, useEffect, useCallback } from 'react';
import { Maximize2, Plus } from 'lucide-react';
import type { Field, AppRecord } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { HistoryPanel } from '../common/HistoryPanel';

const IDX_W   = 52;
const CHECK_W = 32;

const FIELD_ICONS: Record<string, string> = {
  text:'T', number:'#', date:'📅', datetime:'🕐', checkbox:'☑',
  select:'▾', multi_select:'☰', url:'🔗', email:'✉', phone:'📞',
  currency:'₩', percent:'%', rating:'★', long_text:'≡', attachment:'📎',
};


interface CellPos { rowIdx: number; fieldIdx: number; }

interface Props {
  fields: Field[];
  hiddenFields: Set<string>;
  records: AppRecord[];
  onRowExpand: (r: AppRecord) => void;
  onAddRow: (groupVal?: string) => void;
  onAddField: () => void;
  onDeleteRow: (id: string) => void;
  onUpdateField: (id: string, updates: Partial<Pick<Field,'name'|'width'|'type'|'meta'|'required'>>) => void;
  onDeleteField: (id: string) => void;
  onCellSave: (recordId: string, tableId: string, data: Record<string, unknown>) => void;
  tableId: string;
  tableName: string;
  fieldChangeCounts: Record<string, number>;
  cellLastChanged: Record<string, string>;
}

export function GridView({
  fields, hiddenFields, records,
  onRowExpand, onAddRow, onAddField, onDeleteRow,
  onUpdateField, onDeleteField, onCellSave,
  tableId, tableName, fieldChangeCounts, cellLastChanged,
}: Props) {
  const visibleFields = fields.filter(f => !hiddenFields.has(f.id));

  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selCell, setSelCell]   = useState<CellPos | null>(null);
  const [editCell, setEditCell] = useState<CellPos | null>(null);
  const [editValue, setEditValue] = useState<unknown>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [ctxMenu, setCtxMenu]   = useState<{ x: number; y: number; field: Field } | null>(null);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [fieldEditName, setFieldEditName]     = useState('');
  const [fieldEditType, setFieldEditType]     = useState<Field['type']>('text');
  const [fieldEditMeta, setFieldEditMeta]     = useState<Field['meta']>({});
  const [fieldEditRequired, setFieldEditRequired] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null); // 삭제 확인 모달
  const [historyMode, setHistoryMode] = useState<
    | { type: 'table' }
    | { type: 'field'; fieldId: string; fieldName: string }
    | { type: 'record'; recordId: string; recordTitle: string }
    | null
  >(null);
  const [hoverRow, setHoverRow] = useState<string | null>(null);

  const editorRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const cellRefs  = useRef<Map<string, HTMLTableCellElement>>(new Map());

  const now = Date.now();
  const RECENT_MIN = 30;

  const getCellAge = (recId: string, fId: string) => {
    const ts = cellLastChanged[`${recId}:${fId}`];
    if (!ts) return null;
    const d = now - new Date(ts).getTime();
    if (d < 60_000) return 'new';
    if (d < RECENT_MIN * 60_000) return 'recent';
    return 'old';
  };
  const dotColor = (a: ReturnType<typeof getCellAge>) =>
    a === 'new' ? '#20C933' : a === 'recent' ? '#FCAB40' : '#6366F1';

  const getRecord = (i: number) => records[i];
  const getField  = (i: number) => visibleFields[i];

  // ── 편집 시작 ──────────────────────────────────────────────────────────────
  const startEdit = useCallback((pos: CellPos, initialChar?: string) => {
    const r = getRecord(pos.rowIdx);
    const f = getField(pos.fieldIdx);
    if (!r || !f) return; // 수정: 빈 if 블록 제거

    setEditCell(pos);
    const curVal = r.data[f.id];
    setEditValue(initialChar !== undefined ? initialChar : (curVal ?? ''));

    if (['select','multi_select','rating'].includes(f.type)) {
      const key = `${pos.rowIdx}-${pos.fieldIdx}`;
      const el = cellRefs.current.get(key);
      if (el) {
        const rect = el.getBoundingClientRect();
        setDropdownPos({ top: rect.bottom + 2, left: rect.left, width: Math.max(rect.width, 200) });
      }
    }
  }, [visibleFields, records]);

  // ── 편집 확정 ──────────────────────────────────────────────────────────────
  const commitEdit = useCallback(() => {
    if (!editCell) return;
    const r = getRecord(editCell.rowIdx);
    const f = getField(editCell.fieldIdx);
    if (r && f) {
      onCellSave(r.id, r.tableId, { ...r.data, [f.id]: editValue });
    }
    setEditCell(null);
    setDropdownPos(null);
  }, [editCell, editValue, records, visibleFields, onCellSave]);

  const cancelEdit = useCallback(() => {
    setEditCell(null);
    setDropdownPos(null);
  }, []);

  // ── 키보드 내비게이션 ──────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editCell) {
        if (e.key === 'Escape') { cancelEdit(); return; }
        const f = getField(editCell.fieldIdx);
        if (!f) return;
        if (['text','number','url','email','phone','currency','percent','long_text'].includes(f.type)) {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commitEdit();
            setSelCell({ rowIdx: Math.min(editCell.rowIdx + 1, records.length - 1), fieldIdx: editCell.fieldIdx });
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            commitEdit();
            setSelCell({ rowIdx: editCell.rowIdx, fieldIdx: Math.min(editCell.fieldIdx + 1, visibleFields.length - 1) });
          }
        }
        return;
      }

      if (!selCell) return;
      const { rowIdx, fieldIdx } = selCell;

      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        setSelCell({ rowIdx: Math.min(rowIdx + 1, records.length - 1), fieldIdx });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelCell({ rowIdx: Math.max(rowIdx - 1, 0), fieldIdx });
      } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
        e.preventDefault();
        setSelCell({ rowIdx, fieldIdx: Math.min(fieldIdx + 1, visibleFields.length - 1) });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelCell({ rowIdx, fieldIdx: Math.max(fieldIdx - 1, 0) });
      } else if (e.key === 'Escape') {
        setSelCell(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const r = getRecord(rowIdx);
        const f = getField(fieldIdx);
        if (r && f && !['checkbox','select','multi_select','rating','attachment'].includes(f.type)) {
          // 수정: 빈 문자열 대신 null로 클리어
          onCellSave(r.id, r.tableId, { ...r.data, [f.id]: null });
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
        const f = getField(fieldIdx);
        if (f && !['checkbox','attachment'].includes(f.type)) {
          startEdit(selCell, e.key);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selCell, editCell, records, visibleFields, commitEdit, cancelEdit, startEdit]);

  // 에디터 포커스
  useEffect(() => {
    if (editCell) setTimeout(() => editorRef.current?.focus(), 0);
  }, [editCell]);

  // 외부 클릭: 편집 확정 + 컨텍스트 메뉴 닫기
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (editCell && !(e.target as Element).closest('.cell-editor,.cell-dropdown')) {
        commitEdit();
      }
      if (ctxMenu && !(e.target as Element).closest('.ctx-menu')) {
        setCtxMenu(null);
      }
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, [editCell, commitEdit, ctxMenu]);

  // ── 필드 삭제 (confirm 모달 사용 — window.confirm 대신) ────────────────────
  const requestDeleteField = (fieldId: string, fieldName: string) => {
    setCtxMenu(null);
    setEditingField(null);
    setDeleteConfirm({ id: fieldId, name: fieldName });
  };

  const confirmDeleteField = () => {
    if (deleteConfirm) {
      onDeleteField(deleteConfirm.id);
      setDeleteConfirm(null);
    }
  };

  // ── 행 선택 ──────────────────────────────────────────────────────────────
  const toggleRow = (id: string) => setSelectedRows(p => {
    const n = new Set(p);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = () =>
    setSelectedRows(selectedRows.size === records.length ? new Set() : new Set(records.map(r => r.id)));

  const totalChanges = Object.values(fieldChangeCounts).reduce((s, c) => s + c, 0);

  return (
    <>
      {/* ── 그리드 ── */}
      <div className="grid-wrap" onClick={() => setCtxMenu(null)}>
        <table className="grid-table" style={{ minWidth: '100%' }}>
          <colgroup>
            <col style={{ width: CHECK_W }} />
            <col style={{ width: IDX_W }} />
            {visibleFields.map(f => <col key={f.id} style={{ width: f.width ?? 180 }} />)}
            <col style={{ width: 140 }} />
          </colgroup>

          {/* 헤더 */}
          <thead>
            <tr>
              {/* 전체 선택 체크박스 */}
              <th className="grid-th" style={{ width: CHECK_W, padding: 0, textAlign: 'center' }}>
                <div
                  className="at-checkbox"
                  style={{ margin: '0 auto', ...(selectedRows.size > 0 && selectedRows.size === records.length ? { background: 'var(--at-blue)', borderColor: 'var(--at-blue)' } : {}) }}
                  onClick={toggleAll}
                >
                  {selectedRows.size > 0 && selectedRows.size === records.length && (
                    <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                      <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
              </th>

              {/* 이력 버튼 */}
              <th className="grid-th" style={{ width: IDX_W }}>
                <button
                  onClick={() => setHistoryMode({ type: 'table' })}
                  title="전체 변경 이력"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 12 }}
                >
                  🕐
                  {totalChanges > 0 && (
                    <span style={{ fontSize: 10, background: 'var(--at-blue)', color: 'white', borderRadius: 99, padding: '0 4px', fontWeight: 700 }}>
                      {totalChanges > 99 ? '99+' : totalChanges}
                    </span>
                  )}
                </button>
              </th>

              {/* 필드 헤더 */}
              {visibleFields.map(f => {
                const cnt = fieldChangeCounts[f.id] ?? 0;
                return (
                  <th
                    key={f.id}
                    className="grid-th"
                    style={{ width: f.width ?? 180, cursor: 'pointer' }}
                    onDoubleClick={() => {
                      setEditingField(f);
                      setFieldEditName(f.name);
                      setFieldEditType(f.type);
                      setFieldEditMeta({ ...f.meta });
                      setFieldEditRequired(f.required);
                    }}
                    onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setCtxMenu({ x: e.clientX, y: e.clientY, field: f }); }}
                    title="더블클릭: 이름 편집 | 우클릭: 옵션"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ opacity: 0.6, fontSize: 11 }}>{FIELD_ICONS[f.type] ?? 'T'}</span>
                      <span className="truncate flex-1" style={{ fontSize: 12 }}>{f.name}</span>
                      {f.required && <span style={{ color: 'var(--at-red)', fontSize: 11 }}>*</span>}
                      <button
                        onClick={e => { e.stopPropagation(); setHistoryMode({ type: 'field', fieldId: f.id, fieldName: f.name }); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'none', border: 'none', padding: '1px 4px', borderRadius: 'var(--r-md)', cursor: 'pointer', opacity: cnt > 0 ? 1 : 0.3, color: cnt > 0 ? 'var(--at-blue)' : 'var(--text-3)', fontSize: 10, fontWeight: 600 }}
                        title={`이력 ${cnt}건`}
                      >
                        🕐{cnt > 0 ? cnt : ''}
                      </button>
                    </div>
                  </th>
                );
              })}

              {/* 필드 추가 */}
              <th className="grid-th" style={{ width: 140 }}>
                <button
                  onClick={onAddField}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 12, padding: '2px 4px', borderRadius: 'var(--r-md)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--at-blue)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-3)')}
                >
                  <Plus size={13} /> 필드 추가
                </button>
              </th>
            </tr>
          </thead>

          {/* 바디 */}
          <tbody>
            {records.map((row, ri) => (
              <tr
                key={row.id}
                className={`grid-row${selectedRows.has(row.id) ? ' selected' : ''}`}
                onMouseEnter={() => setHoverRow(row.id)}
                onMouseLeave={() => setHoverRow(null)}
              >
                {/* 체크박스 */}
                <td className="grid-td" style={{ width: CHECK_W, padding: 0, textAlign: 'center' }}>
                  <div
                    className={`at-checkbox${selectedRows.has(row.id) ? ' checked' : ''}`}
                    style={{ margin: '0 auto' }}
                    onClick={() => toggleRow(row.id)}
                  >
                    {selectedRows.has(row.id) && (
                      <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                        <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </td>

                {/* 번호 + 확장/삭제 버튼 */}
                <td className="grid-td" style={{ width: IDX_W, textAlign: 'center', padding: 0 }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    {hoverRow === row.id ? (
                      <div style={{ display: 'flex', gap: 1 }}>
                        <button
                          title="레코드 확장"
                          onClick={() => onRowExpand(row)}
                          style={{ padding: 3, borderRadius: 3, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', display: 'flex' }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#EEE')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                        >
                          <Maximize2 size={12} />
                        </button>
                        <button
                          title="행 삭제"
                          onClick={() => { if (window.confirm('이 레코드를 삭제하시겠습니까?')) onDeleteRow(row.id); }}
                          style={{ padding: 3, borderRadius: 3, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--at-red)', display: 'flex', fontSize: 12, fontWeight: 700 }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#FFF0F3')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{ri + 1}</span>
                    )}
                  </div>
                </td>

                {/* 셀 */}
                {visibleFields.map((f, cellFi) => {
                  const isEditing  = editCell?.rowIdx === ri && editCell?.fieldIdx === cellFi;
                  const isSelected = selCell?.rowIdx === ri && selCell?.fieldIdx === cellFi && !editCell;
                  const age = getCellAge(row.id, f.id);
                  const cellKey = `${ri}-${cellFi}`;

                  return (
                    <td
                      key={f.id}
                      ref={el => { if (el) cellRefs.current.set(cellKey, el); else cellRefs.current.delete(cellKey); }}
                      className={`grid-td${isSelected ? ' cell-selected' : ''}${isEditing ? ' cell-editing' : ''}`}
                      style={{ width: f.width ?? 180, maxWidth: f.width ?? 180 }}
                      onClick={() => {
                        if (isEditing) return;
                        setSelCell({ rowIdx: ri, fieldIdx: cellFi });
                        if (f.type === 'checkbox') {
                          onCellSave(row.id, row.tableId, { ...row.data, [f.id]: !row.data[f.id] });
                        }
                      }}
                      onDoubleClick={() => {
                        if (!['checkbox','attachment'].includes(f.type)) {
                          startEdit({ rowIdx: ri, fieldIdx: cellFi });
                        } else if (f.type === 'attachment') {
                          onRowExpand(row);
                        }
                      }}
                    >
                      {isEditing ? (
                        <InlineCellEditor
                          field={f}
                          value={editValue}
                          onChange={setEditValue}
                          onCommit={commitEdit}
                          onCancel={cancelEdit}
                          inputRef={editorRef}
                          dropdownPos={dropdownPos}
                        />
                      ) : (
                        <>
                          <CellRenderer field={f} value={row.data[f.id]} compact />
                          {age && (
                            <span style={{ position: 'absolute', bottom: 2, right: 3, width: 5, height: 5, borderRadius: '50%', background: dotColor(age), opacity: age === 'old' ? 0.35 : 0.8 }} />
                          )}
                        </>
                      )}
                    </td>
                  );
                })}

                <td className="grid-td" style={{ width: 140 }} />
              </tr>
            ))}

            {/* 행 추가 버튼 */}
            <tr>
              <td className="grid-td" style={{ width: CHECK_W }} />
              <td className="grid-td" style={{ width: IDX_W, textAlign: 'center' }}>
                <button onClick={() => onAddRow()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--at-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                  <Plus size={14} />
                </button>
              </td>
              <td colSpan={visibleFields.length + 1} className="grid-td">
                <button onClick={() => onAddRow()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--at-blue)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-3)')}
                >
                  <Plus size={12} /> 레코드 추가
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── 컨텍스트 메뉴 (우클릭) ── */}
      {ctxMenu && (
        <div
          className="ctx-menu"
          style={{ position: 'fixed', top: ctxMenu.y, left: ctxMenu.x, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-lg)', padding: 5, zIndex: 500, minWidth: 180 }}
          onClick={e => e.stopPropagation()}
        >
          <div style={{ padding: '4px 10px 7px', fontSize: 11, color: 'var(--text-3)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>{FIELD_ICONS[ctxMenu.field.type]}</span>
            <span className="truncate">{ctxMenu.field.name}</span>
          </div>
          <div className="divider" />

          <CtxBtn icon="✎" label="필드 편집" onClick={() => {
            setEditingField(ctxMenu.field);
            setFieldEditName(ctxMenu.field.name);
            setFieldEditType(ctxMenu.field.type);
            setFieldEditMeta({ ...ctxMenu.field.meta });
            setFieldEditRequired(ctxMenu.field.required);
            setCtxMenu(null);
          }} />
          <CtxBtn icon="🕐" label="변경 이력" onClick={() => {
            setHistoryMode({ type: 'field', fieldId: ctxMenu.field.id, fieldName: ctxMenu.field.name });
            setCtxMenu(null);
          }} />

          {!ctxMenu.field.isPrimary && (
            <>
              <div className="divider" />
              {/* 수정: confirm 대신 별도 삭제 확인 모달 사용 */}
              <CtxBtn icon="🗑" label="필드 삭제" danger onClick={() => {
                requestDeleteField(ctxMenu.field.id, ctxMenu.field.name);
              }} />
            </>
          )}
        </div>
      )}

      {/* ── 필드 편집 모달 (이름 + 타입 + 옵션) ── */}
      {editingField && (
        <FieldEditModal
          field={editingField}
          name={fieldEditName}
          type={fieldEditType}
          meta={fieldEditMeta}
          required={fieldEditRequired}
          onNameChange={setFieldEditName}
          onTypeChange={(t) => {
            setFieldEditType(t);
            // select/multi_select로 바꿀 때 기존 options 유지 or 초기화
            if ((t === 'select' || t === 'multi_select') && !fieldEditMeta.options?.length) {
              setFieldEditMeta({ options: [] });
            } else if (t !== 'select' && t !== 'multi_select') {
              setFieldEditMeta({});
            }
          }}
          onMetaChange={setFieldEditMeta}
          onRequiredChange={setFieldEditRequired}
          onSave={() => {
            if (!fieldEditName.trim()) return;
            onUpdateField(editingField.id, {
              name: fieldEditName.trim(),
              type: fieldEditType,
              meta: fieldEditMeta,
              required: fieldEditRequired,
            });
            setEditingField(null);
          }}
          onDelete={!editingField.isPrimary
            ? () => requestDeleteField(editingField.id, editingField.name)
            : undefined
          }
          onClose={() => setEditingField(null)}
        />
      )}

      {/* ── 필드 삭제 확인 모달 (window.confirm 대체) ── */}
      {deleteConfirm && (
        <div className="modal-backdrop" style={{ zIndex: 600 }} onClick={e => e.target === e.currentTarget && setDeleteConfirm(null)}>
          <div className="modal" style={{ width: 340, padding: 24, gap: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 40 }}>🗑</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>필드를 삭제하시겠습니까?</div>
              <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>
                <strong>"{deleteConfirm.name}"</strong> 필드와<br />
                해당 필드의 모든 데이터가 영구 삭제됩니다.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn btn-outline" style={{ minWidth: 80 }} onClick={() => setDeleteConfirm(null)}>취소</button>
              <button className="btn btn-danger" style={{ minWidth: 80 }} onClick={confirmDeleteField}>삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* ── 이력 패널 ── */}
      {historyMode && (
        <HistoryPanel
          mode={
            historyMode.type === 'table'
              ? { type: 'table', tableId, tableName }
              : historyMode.type === 'field'
              ? { type: 'field', tableId, fieldId: historyMode.fieldId, fieldName: historyMode.fieldName }
              : { type: 'record', tableId, recordId: historyMode.recordId, recordTitle: historyMode.recordTitle }
          }
          fields={fields}
          onClose={() => setHistoryMode(null)}
        />
      )}

      {/* ── 다중 선택 행 액션 바 ── */}
      {selectedRows.size > 0 && (
        <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: 'var(--text)', color: 'white', borderRadius: 'var(--r-lg)', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: 'var(--shadow-lg)', zIndex: 50, fontSize: 12, fontWeight: 500 }}>
          <span>{selectedRows.size}개 선택됨</span>
          <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,.2)' }} />
          <button style={{ color: 'white', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setSelectedRows(new Set())}>선택 해제</button>
          <button
            style={{ color: '#FF8080', background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={() => {
              if (window.confirm(`${selectedRows.size}개 행을 삭제하시겠습니까?`)) {
                selectedRows.forEach(id => onDeleteRow(id));
                setSelectedRows(new Set());
              }
            }}
          >
            삭제
          </button>
        </div>
      )}
    </>
  );
}

// ── 필드 편집 모달 ──────────────────────────────────────────────────────────
const ALL_FIELD_TYPES: { type: Field['type']; label: string; icon: string; group: string }[] = [
  { type: 'text',         label: '텍스트',      icon: 'T',  group: '기본' },
  { type: 'number',       label: '숫자',        icon: '#',  group: '기본' },
  { type: 'checkbox',     label: '체크박스',    icon: '☑',  group: '기본' },
  { type: 'date',         label: '날짜',        icon: '📅', group: '기본' },
  { type: 'select',       label: '단일 선택',   icon: '▾',  group: '선택' },
  { type: 'multi_select', label: '다중 선택',   icon: '☰',  group: '선택' },
  { type: 'long_text',    label: '긴 텍스트',   icon: '≡',  group: '텍스트' },
  { type: 'url',          label: 'URL',          icon: '🔗', group: '텍스트' },
  { type: 'email',        label: '이메일',       icon: '✉',  group: '텍스트' },
  { type: 'phone',        label: '전화번호',     icon: '📞', group: '텍스트' },
  { type: 'currency',     label: '통화',         icon: '₩',  group: '숫자' },
  { type: 'percent',      label: '퍼센트',       icon: '%',  group: '숫자' },
  { type: 'rating',       label: '평점',         icon: '★',  group: '기타' },
  { type: 'datetime',     label: '날짜+시간',    icon: '🕐', group: '기타' },
  { type: 'attachment',   label: '사진/파일',    icon: '📎', group: '기타' },
];

const OPT_COLORS = ['#EF4444','#F59E0B','#10B981','#3B82F6','#8B46FF','#EC4899','#6B7280','#14B8A6','#F97316','#06B6D4'];

function FieldEditModal({ field, name, type, meta, required, onNameChange, onTypeChange, onMetaChange, onRequiredChange, onSave, onDelete, onClose }: {
  field: Field;
  name: string; type: Field['type']; meta: Field['meta']; required: boolean;
  onNameChange: (v: string) => void;
  onTypeChange: (t: Field['type']) => void;
  onMetaChange: (m: Field['meta']) => void;
  onRequiredChange: (v: boolean) => void;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const typeChanged = type !== field.type;
  const [showTypeWarning, setShowTypeWarning] = useState(false);

  // 타입 변경 시 경고 표시
  const handleTypeChange = (t: Field['type']) => {
    onTypeChange(t);
    if (t !== field.type) setShowTypeWarning(true);
    else setShowTypeWarning(false);
  };

  // 선택지 추가/수정/삭제
  const opts = meta.options ?? [];
  const addOption = () => {
    const newOpt = { id: crypto.randomUUID(), label: `옵션 ${opts.length + 1}`, color: OPT_COLORS[opts.length % OPT_COLORS.length] };
    onMetaChange({ ...meta, options: [...opts, newOpt] });
  };
  const updateOption = (id: string, label: string) => {
    onMetaChange({ ...meta, options: opts.map(o => o.id === id ? { ...o, label } : o) });
  };
  const updateOptionColor = (id: string, color: string) => {
    onMetaChange({ ...meta, options: opts.map(o => o.id === id ? { ...o, color } : o) });
  };
  const removeOption = (id: string) => {
    onMetaChange({ ...meta, options: opts.filter(o => o.id !== id) });
  };

  const groups = Array.from(new Set(ALL_FIELD_TYPES.map(f => f.group)));

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 420, padding: 0, gap: 0, maxHeight: '88vh', overflowY: 'auto' }}>

        {/* 헤더 */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>필드 편집</div>
          <button className="btn-icon" onClick={onClose} style={{ fontSize: 18, color: 'var(--text-2)' }}>×</button>
        </div>

        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* 필드 이름 */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 5 }}>필드 이름</label>
            <input
              autoFocus
              className="form-input"
              value={name}
              onChange={e => onNameChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') onSave(); if (e.key === 'Escape') onClose(); }}
              placeholder="필드 이름 입력..."
            />
          </div>

          {/* 필드 타입 선택 */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span>필드 타입</span>
              {typeChanged && (
                <span style={{ fontSize: 10, color: 'var(--at-orange, #F59E0B)', background: '#FEF3C7', padding: '1px 7px', borderRadius: 'var(--r-round)', fontWeight: 500 }}>
                  변경됨
                </span>
              )}
            </label>

            {groups.map(group => (
              <div key={group} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 5 }}>{group}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {ALL_FIELD_TYPES.filter(f => f.group === group).map(ft => {
                    const isActive = type === ft.type;
                    const isOriginal = field.type === ft.type;
                    return (
                      <button
                        key={ft.type}
                        onClick={() => handleTypeChange(ft.type)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6,
                          padding: '7px 9px', borderRadius: 'var(--r-md)', cursor: 'pointer',
                          border: isActive
                            ? '2px solid var(--at-blue)'
                            : '1.5px solid var(--border)',
                          background: isActive ? 'var(--at-blue-light)' : 'white',
                          color: isActive ? 'var(--at-blue)' : 'var(--text)',
                          fontWeight: isActive ? 600 : 400,
                          fontSize: 12, textAlign: 'left',
                          transition: 'all .12s',
                          position: 'relative',
                        }}
                      >
                        <span style={{ fontSize: 13, flexShrink: 0 }}>{ft.icon}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ft.label}</span>
                        {isOriginal && !isActive && (
                          <span style={{ position: 'absolute', top: 2, right: 3, fontSize: 8, color: 'var(--text-3)', background: 'var(--bg)', borderRadius: 3, padding: '0 3px', fontWeight: 600 }}>현재</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* 타입 변경 경고 */}
            {showTypeWarning && (
              <div style={{ marginTop: 8, padding: '8px 12px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 'var(--r-md)', fontSize: 12, color: '#92400E', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <span style={{ flexShrink: 0, marginTop: 1 }}>⚠️</span>
                <div>
                  <div style={{ fontWeight: 600 }}>타입을 변경하면 기존 데이터가 변환됩니다</div>
                  <div style={{ marginTop: 2, opacity: 0.8 }}>
                    {type === 'select' || type === 'multi_select' || type === 'attachment'
                      ? '호환되지 않는 데이터는 삭제됩니다.'
                      : '가능한 경우 자동 변환하며, 불가능한 값은 비워집니다.'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 선택지 편집 (select / multi_select) */}
          {(type === 'select' || type === 'multi_select') && (
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 8 }}>
                선택지 옵션 <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>({opts.length}개)</span>
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                {opts.map(opt => (
                  <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {/* 색상 피커 */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div style={{ width: 24, height: 24, borderRadius: '50%', background: opt.color, cursor: 'pointer', border: '2px solid transparent', boxShadow: '0 0 0 1px rgba(0,0,0,.1)' }} />
                      <input
                        type="color"
                        value={opt.color}
                        onChange={e => updateOptionColor(opt.id, e.target.value)}
                        style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                        title="색상 변경"
                      />
                    </div>

                    {/* 라벨 */}
                    <input
                      className="form-input"
                      value={opt.label}
                      onChange={e => updateOption(opt.id, e.target.value)}
                      style={{ flex: 1, padding: '5px 9px' }}
                      placeholder="옵션 이름"
                    />

                    {/* 삭제 */}
                    <button
                      onClick={() => removeOption(opt.id)}
                      style={{ padding: '4px 6px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-3)', borderRadius: 'var(--r-md)', fontSize: 16, lineHeight: 1 }}
                      onMouseEnter={e => { (e.currentTarget.style.color = 'var(--at-red)'); (e.currentTarget.style.background = '#FFF0F3'); }}
                      onMouseLeave={e => { (e.currentTarget.style.color = 'var(--text-3)'); (e.currentTarget.style.background = 'none'); }}
                      title="옵션 삭제"
                    >×</button>
                  </div>
                ))}
              </div>

              <button
                className="btn btn-ghost btn-sm"
                style={{ marginTop: 8, width: '100%', justifyContent: 'center', border: '1.5px dashed var(--border)' }}
                onClick={addOption}
              >
                + 옵션 추가
              </button>
            </div>
          )}

          {/* 평점 최대값 */}
          {type === 'rating' && (
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6 }}>최대 별점</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[3, 5, 7, 10].map(n => (
                  <button key={n}
                    onClick={() => onMetaChange({ ...meta, maxRating: n })}
                    style={{ padding: '5px 14px', border: `1.5px solid ${(meta.maxRating ?? 5) === n ? 'var(--at-blue)' : 'var(--border)'}`, background: (meta.maxRating ?? 5) === n ? 'var(--at-blue-light)' : 'white', color: (meta.maxRating ?? 5) === n ? 'var(--at-blue)' : 'var(--text)', borderRadius: 'var(--r-md)', cursor: 'pointer', fontWeight: (meta.maxRating ?? 5) === n ? 700 : 400, fontSize: 13 }}
                  >
                    {'★'.repeat(Math.min(n, 5))}{n > 5 ? `(${n})` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 통화 기호 */}
          {type === 'currency' && (
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: 6 }}>통화 기호</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['₩', '$', '€', '¥', '£'].map(sym => (
                  <button key={sym}
                    onClick={() => onMetaChange({ ...meta, currencySymbol: sym })}
                    style={{ padding: '5px 14px', border: `1.5px solid ${(meta.currencySymbol ?? '₩') === sym ? 'var(--at-blue)' : 'var(--border)'}`, background: (meta.currencySymbol ?? '₩') === sym ? 'var(--at-blue-light)' : 'white', color: (meta.currencySymbol ?? '₩') === sym ? 'var(--at-blue)' : 'var(--text)', borderRadius: 'var(--r-md)', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
                  >{sym}</button>
                ))}
              </div>
            </div>
          )}

          {/* 필수 여부 */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}>
            <div
              onClick={() => onRequiredChange(!required)}
              style={{ width: 36, height: 20, borderRadius: 10, background: required ? 'var(--at-blue)' : 'var(--border)', position: 'relative', transition: 'background .15s', flexShrink: 0 }}
            >
              <div style={{ position: 'absolute', top: 3, left: required ? 18 : 3, width: 14, height: 14, borderRadius: '50%', background: 'white', transition: 'left .15s', boxShadow: '0 1px 3px rgba(0,0,0,.2)' }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 500 }}>필수 입력 필드</span>
          </label>

        </div>

        {/* 푸터 */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', position: 'sticky', bottom: 0, background: 'white' }}>
          {onDelete && (
            <button className="btn btn-danger btn-sm" style={{ marginRight: 'auto' }} onClick={onDelete}>
              🗑 삭제
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          <button
            className="btn btn-primary"
            disabled={!name.trim()}
            style={{ opacity: !name.trim() ? 0.5 : 1 }}
            onClick={onSave}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 컨텍스트 메뉴 버튼 ──────────────────────────────────────────────────────
function CtxBtn({ icon, label, onClick, danger }: { icon: string; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '6px 10px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: 'var(--r-md)', fontSize: 13, color: danger ? 'var(--at-red)' : 'var(--text)', textAlign: 'left' }}
      onMouseEnter={e => (e.currentTarget.style.background = danger ? '#FFF0F3' : 'var(--surface-hover)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
    >
      <span style={{ width: 18, textAlign: 'center', fontSize: 14 }}>{icon}</span>
      {label}
    </button>
  );
}

// ── 인라인 셀 에디터 ──────────────────────────────────────────────────────────
function InlineCellEditor({ field, value, onChange, onCommit, onCancel, inputRef, dropdownPos }: {
  field: Field; value: unknown; onChange: (v: unknown) => void;
  onCommit: () => void; onCancel: () => void;
  inputRef: React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  dropdownPos: { top: number; left: number; width: number } | null;
}) {
  if (field.type === 'select') {
    const opts = field.meta.options ?? [];
    if (!dropdownPos) return null;
    return (
      <div className="cell-dropdown" style={{ top: dropdownPos.top, left: dropdownPos.left, minWidth: dropdownPos.width, position: 'fixed' }}>
        {Boolean(value) && (
          <div className="cell-dropdown-item" onClick={() => { onChange(null); onCommit(); }}>
            <span style={{ color: 'var(--text-3)' }}>✕</span>
            <span style={{ color: 'var(--text-2)' }}>선택 해제</span>
          </div>
        )}
        {opts.map(o => (
          <div key={o.id} className={`cell-dropdown-item${value === o.label ? ' selected' : ''}`}
            onClick={() => { onChange(o.label); onCommit(); }}>
            <span className="badge" style={{ background: o.color + '20', color: o.color, borderRadius: 99 }}>{o.label}</span>
            {value === o.label && <span style={{ marginLeft: 'auto', color: 'var(--at-blue)', fontSize: 12 }}>✓</span>}
          </div>
        ))}
      </div>
    );
  }

  if (field.type === 'multi_select') {
    const opts = field.meta.options ?? [];
    const selected: string[] = Array.isArray(value) ? (value as string[]) : [];
    if (!dropdownPos) return null;
    return (
      <div className="cell-dropdown" style={{ top: dropdownPos.top, left: dropdownPos.left, minWidth: dropdownPos.width, position: 'fixed' }}>
        {opts.map(o => {
          const active = selected.includes(o.label);
          return (
            <div key={o.id} className={`cell-dropdown-item${active ? ' selected' : ''}`}
              onClick={() => onChange(active ? selected.filter(s => s !== o.label) : [...selected, o.label])}>
              <div className={`at-checkbox${active ? ' checked' : ''}`} style={{ width: 14, height: 14 }}>
                {active && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </div>
              <span className="badge" style={{ background: o.color + '20', color: o.color, borderRadius: 99 }}>{o.label}</span>
            </div>
          );
        })}
        <div className="divider" />
        <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 2 }} onClick={onCommit}>확인</button>
      </div>
    );
  }

  if (field.type === 'rating') {
    const max = field.meta.maxRating ?? 5;
    const num = Number(value ?? 0);
    if (!dropdownPos) return null;
    return (
      <div style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left, background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: '8px 12px', boxShadow: 'var(--shadow-md)', display: 'flex', gap: 4 }}>
        {Array.from({ length: max }, (_, i) => (
          <button key={i} onClick={() => { onChange(num === i + 1 ? 0 : i + 1); onCommit(); }}
            style={{ fontSize: 22, background: 'none', border: 'none', cursor: 'pointer', color: i < num ? '#FCAB40' : 'var(--border)', transition: 'color .1s' }}>★</button>
        ))}
      </div>
    );
  }

  if (field.type === 'long_text') {
    return (
      <textarea
        ref={r => { (inputRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = r; }}
        className="cell-editor"
        value={String(value ?? '')}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}
        style={{ height: 80, resize: 'none', paddingTop: 6 }}
      />
    );
  }

  if (field.type === 'date' || field.type === 'datetime') {
    return (
      <input
        ref={r => { (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = r; }}
        type={field.type === 'datetime' ? 'datetime-local' : 'date'}
        className="cell-editor"
        value={String(value ?? '')}
        onChange={e => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={e => { if (e.key === 'Escape') onCancel(); if (e.key === 'Enter') onCommit(); }}
      />
    );
  }

  return (
    <input
      ref={r => { (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = r; }}
      className="cell-editor"
      type={field.type === 'number' || field.type === 'currency' || field.type === 'percent' ? 'number' : 'text'}
      value={String(value ?? '')}
      onChange={e => onChange(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Escape') onCancel();
        if (e.key === 'Enter') onCommit();
      }}
    />
  );
}
