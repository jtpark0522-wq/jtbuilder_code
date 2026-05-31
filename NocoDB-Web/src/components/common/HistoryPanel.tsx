import { useEffect, useState } from 'react';
import type { AuditEntry, AuditAction } from '../../store/audit';
import {
  getAuditByTable, getAuditByField, getAuditByRecord,
  formatValue, relativeTime, absoluteTime,
  ACTION_LABEL, ACTION_COLOR,
  clearAuditByTable,
} from '../../store/audit';

import type { Field } from '../../types';

type PanelMode =
  | { type: 'table'; tableId: string; tableName: string }
  | { type: 'field'; tableId: string; fieldId: string; fieldName: string }
  | { type: 'record'; tableId: string; recordId: string; recordTitle: string };

interface Props {
  mode: PanelMode;
  fields: Field[];
  onClose: () => void;
  onClearAll?: () => void;
}

// ── 액션 아이콘 ─────────────────────────────────────────────────────────────

function ActionBadge({ action }: { action: AuditAction }) {
  const icons: Record<AuditAction, string> = { create: '＋', update: '✎', delete: '✕' };
  const color = ACTION_COLOR[action];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: 22, height: 22, borderRadius: '50%',
      background: color + '18', color, fontSize: 12, fontWeight: 700, flexShrink: 0,
    }}>
      {icons[action]}
    </span>
  );
}

// ── 단일 이력 행 ─────────────────────────────────────────────────────────────

function AuditRow({ entry, showField = true }: { entry: AuditEntry; showField?: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background .12s' }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-variant)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      onClick={() => setExpanded(p => !p)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ActionBadge action={entry.action} />

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* 첫째 줄: 레코드 제목 + 필드명 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>
              {entry.recordTitle}
            </span>
            {showField && entry.fieldName && (
              <>
                <span style={{ color: 'var(--text-disabled)', fontSize: 11 }}>›</span>
                <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 500, background: 'var(--primary)10', padding: '1px 6px', borderRadius: 'var(--radius-round)' }}>
                  {entry.fieldName}
                </span>
              </>
            )}
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-disabled)', whiteSpace: 'nowrap' }}>
              {ACTION_LABEL[entry.action]}
            </span>
          </div>

          {/* 둘째 줄: 변경 요약 */}
          {entry.action === 'update' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, fontSize: 12 }}>
              <span style={{ color: 'var(--danger)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {formatValue(entry.oldValue)}
              </span>
              <span style={{ color: 'var(--text-disabled)' }}>→</span>
              <span style={{ color: 'var(--success)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {formatValue(entry.newValue)}
              </span>
            </div>
          )}
          {entry.action === 'create' && (
            <div style={{ marginTop: 3, fontSize: 12, color: 'var(--success)' }}>
              새 레코드가 추가되었습니다
            </div>
          )}
          {entry.action === 'delete' && (
            <div style={{ marginTop: 3, fontSize: 12, color: 'var(--danger)' }}>
              레코드가 삭제되었습니다
            </div>
          )}
        </div>

        {/* 시간 */}
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{relativeTime(entry.timestamp)}</div>
          <div style={{ fontSize: 10, color: 'var(--text-disabled)' }}>{entry.user}</div>
        </div>

        <span style={{ color: 'var(--text-disabled)', fontSize: 12 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* 펼쳐진 상세 */}
      {expanded && (
        <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--bg)', borderRadius: 'var(--radius-md)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <DetailRow label="변경자" value={entry.user} />
          <DetailRow label="일시" value={absoluteTime(entry.timestamp)} />
          {entry.fieldName && <DetailRow label="필드" value={entry.fieldName} />}
          {entry.action === 'update' && (
            <>
              <DetailRow label="변경 전" value={formatValue(entry.oldValue)} color="var(--danger)" />
              <DetailRow label="변경 후" value={formatValue(entry.newValue)} color="var(--success)" />
            </>
          )}
          <DetailRow label="레코드 ID" value={entry.recordId.slice(0, 8) + '…'} mono />
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, color, mono }: { label: string; value: string; color?: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <span style={{ color: 'var(--text-disabled)', minWidth: 56, flexShrink: 0 }}>{label}</span>
      <span style={{ color: color ?? 'var(--text)', fontFamily: mono ? 'monospace' : undefined }}>{value}</span>
    </div>
  );
}

// ── 메인 패널 ────────────────────────────────────────────────────────────────

export function HistoryPanel({ mode, onClose, onClearAll }: Props) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [filterAction, setFilterAction] = useState<AuditAction | 'all'>('all');
  const [search, setSearch] = useState('');

  const load = () => {
    let data: AuditEntry[] = [];
    if (mode.type === 'table') data = getAuditByTable(mode.tableId);
    else if (mode.type === 'field') data = getAuditByField(mode.tableId, mode.fieldId);
    else if (mode.type === 'record') data = getAuditByRecord(mode.tableId, mode.recordId);
    setEntries(data);
  };

  useEffect(() => { load(); }, [mode]);

  const filtered = entries.filter(e => {
    if (filterAction !== 'all' && e.action !== filterAction) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        e.recordTitle.toLowerCase().includes(q) ||
        (e.fieldName ?? '').toLowerCase().includes(q) ||
        formatValue(e.oldValue).toLowerCase().includes(q) ||
        formatValue(e.newValue).toLowerCase().includes(q)
      );
    }
    return true;
  });

  // 패널 제목
  const title = mode.type === 'table' ? `변경 이력 — ${mode.tableName}`
    : mode.type === 'field' ? `필드 이력 — ${mode.fieldName}`
    : `레코드 이력 — ${mode.recordTitle}`;

  const handleClear = () => {
    if (!confirm('이 테이블의 전체 이력을 삭제하시겠습니까?')) return;
    clearAuditByTable(mode.tableId);
    onClearAll?.();
    load();
  };

  return (
    <div style={{
      position: 'fixed', top: 0, right: 0, bottom: 0, width: 420,
      background: 'white', boxShadow: '-4px 0 24px rgba(0,0,0,.12)',
      display: 'flex', flexDirection: 'column', zIndex: 200,
      borderLeft: '1px solid var(--border)',
    }}>
      {/* 헤더 */}
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>📋</span>
            <span style={{ fontWeight: 700, fontSize: 14, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
          </div>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            {mode.type === 'table' && (
              <button
                onClick={handleClear}
                style={{ fontSize: 11, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px', borderRadius: 4 }}
                title="전체 이력 삭제"
              >이력 초기화</button>
            )}
            <button className="icon-btn" onClick={onClose} style={{ fontSize: 18 }}>×</button>
          </div>
        </div>

        {/* 통계 칩 */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          {(['all', 'create', 'update', 'delete'] as const).map(a => {
            const cnt = a === 'all' ? entries.length : entries.filter(e => e.action === a).length;
            const color = a === 'all' ? 'var(--text-secondary)' : ACTION_COLOR[a];
            return (
              <button key={a}
                onClick={() => setFilterAction(a)}
                style={{
                  padding: '3px 10px', borderRadius: 'var(--radius-round)', fontSize: 12, fontWeight: 600,
                  border: `1.5px solid ${filterAction === a ? color : 'var(--border)'}`,
                  background: filterAction === a ? color + '15' : 'transparent',
                  color: filterAction === a ? color : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                {a === 'all' ? '전체' : ACTION_LABEL[a]} {cnt > 0 && <span>({cnt})</span>}
              </button>
            );
          })}
        </div>

        {/* 검색 */}
        <input
          className="form-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="레코드명·필드명·값으로 검색…"
          style={{ fontSize: 12 }}
        />
      </div>

      {/* 이력 목록 */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60%', gap: 10, color: 'var(--text-disabled)' }}>
            <span style={{ fontSize: 40 }}>📭</span>
            <span style={{ fontSize: 14 }}>변경 이력이 없습니다</span>
            {search && <span style={{ fontSize: 12 }}>검색어: "{search}"</span>}
          </div>
        ) : (
          filtered.map(e => (
            <AuditRow key={e.id} entry={e} showField={mode.type !== 'field'} />
          ))
        )}
      </div>

      {/* 푸터 */}
      <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-disabled)', textAlign: 'center', flexShrink: 0 }}>
        총 {filtered.length}건 (최신순) · 최대 5,000건 유지
      </div>
    </div>
  );
}
