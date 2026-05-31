import { useState } from 'react';
import { Eye, EyeOff, Filter, ArrowUpDown, Search, X, RowsIcon, Plus } from 'lucide-react';
import type { Field } from '../../types';

interface Props {
  fields: Field[];
  hiddenFields: Set<string>;
  onToggleField: (id: string) => void;
  searchQuery: string;
  onSearch: (q: string) => void;
  onAddRecord: () => void;
}

export function Toolbar({ fields, hiddenFields, onToggleField, searchQuery, onSearch, onAddRecord }: Props) {
  const [showHide, setShowHide] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const hiddenCount = hiddenFields.size;

  return (
    <div className="toolbar">
      {/* ── 숨기기 ── */}
      <div style={{ position: 'relative' }}>
        <button
          className={`toolbar-btn${hiddenCount > 0 ? ' active' : ''}`}
          onClick={() => { setShowHide(v => !v); setShowSearch(false); }}
        >
          {hiddenCount > 0 ? <EyeOff size={14} /> : <Eye size={14} />}
          필드 숨기기
          {hiddenCount > 0 && (
            <span style={{ background: 'var(--at-blue)', color: 'white', borderRadius: 'var(--r-round)', padding: '0 5px', fontSize: 10, fontWeight: 700 }}>
              {hiddenCount}
            </span>
          )}
        </button>

        {showHide && (
          <div className="cell-dropdown" style={{ top: '100%', left: 0, minWidth: 220 }}>
            <div style={{ padding: '4px 6px 6px', fontSize: 11, color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              필드 표시/숨기기
            </div>
            {fields.map(f => (
              <div
                key={f.id}
                className="cell-dropdown-item"
                onClick={() => onToggleField(f.id)}
                style={{ justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontSize: 13 }}>{FIELD_ICONS[f.type] ?? 'T'}</span>
                  <span>{f.name}</span>
                  {f.isPrimary && <span style={{ fontSize: 10, color: 'var(--text-3)' }}>기본</span>}
                </div>
                <div style={{ width: 28, height: 16, borderRadius: 8, background: hiddenFields.has(f.id) ? 'var(--border)' : 'var(--at-blue)', transition: 'background .15s', position: 'relative', flexShrink: 0 }}>
                  <div style={{ position: 'absolute', top: 2, left: hiddenFields.has(f.id) ? 2 : 12, width: 12, height: 12, borderRadius: '50%', background: 'white', transition: 'left .15s', boxShadow: '0 1px 2px rgba(0,0,0,.2)' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ToolbarDivider />

      {/* ── 필터 (UI only) ── */}
      <button className="toolbar-btn">
        <Filter size={14} />
        필터
      </button>

      {/* ── 정렬 (UI only) ── */}
      <button className="toolbar-btn">
        <ArrowUpDown size={14} />
        정렬
      </button>

      {/* ── 행 높이 ── */}
      <button className="toolbar-btn">
        <RowsIcon size={14} />
        행 높이
      </button>

      <div style={{ flex: 1 }} />

      {/* ── 검색 ── */}
      {showSearch ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '3px 8px' }}>
          <Search size={13} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
          <input
            autoFocus
            value={searchQuery}
            onChange={e => onSearch(e.target.value)}
            placeholder="검색…"
            style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 12, width: 140, color: 'var(--text)' }}
            onKeyDown={e => e.key === 'Escape' && (setShowSearch(false), onSearch(''))}
          />
          {searchQuery && (
            <button onClick={() => onSearch('')} style={{ display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)' }}>
              <X size={12} />
            </button>
          )}
        </div>
      ) : (
        <button className="toolbar-btn" onClick={() => setShowSearch(true)}>
          <Search size={14} />
          검색
        </button>
      )}

      <ToolbarDivider />

      {/* ── 레코드 추가 ── */}
      <button className="btn btn-primary btn-sm" onClick={onAddRecord}>
        <Plus size={13} />
        레코드 추가
      </button>
    </div>
  );
}

function ToolbarDivider() {
  return <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px', flexShrink: 0 }} />;
}

const FIELD_ICONS: Record<string, string> = {
  text:'T', number:'#', date:'📅', datetime:'🕐', checkbox:'☑',
  select:'▾', multi_select:'☰', url:'🔗', email:'✉', phone:'📞',
  currency:'₩', percent:'%', rating:'★', long_text:'≡', attachment:'📎',
};
