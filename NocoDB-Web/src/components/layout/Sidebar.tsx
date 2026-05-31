import { useState } from 'react';
import {
  Database, Table2, Plus, ChevronDown, ChevronRight,
  Grid3x3, Kanban, Image, LayoutDashboard, Trash2,
} from 'lucide-react';
import type { Base, Table, View } from '../../types';

interface Props {
  bases: Base[];
  tables: Table[];
  views: View[];
  activeBase: Base | null;
  activeTable: Table | null;
  activeViewId: string | null;
  onBaseSelect: (b: Base) => void;
  onTableSelect: (t: Table) => void;
  onViewSelect: (id: string) => void;
  onCreateBase: () => void;
  onCreateTable: () => void;
  onCreateView: (type: View['type']) => void;
  onDeleteTable: (id: string) => void;
}

const VIEW_ICONS: Record<string, React.ReactNode> = {
  grid:    <Grid3x3    size={13} />,
  kanban:  <Kanban     size={13} />,
  gallery: <Image      size={13} />,
  form:    <LayoutDashboard size={13} />,
};
const VIEW_LABEL: Record<string, string> = {
  grid: '그리드', kanban: '칸반', gallery: '갤러리', form: '폼',
};

export function Sidebar({
  bases, tables, views,
  activeBase, activeTable, activeViewId,
  onBaseSelect, onTableSelect, onViewSelect,
  onCreateBase, onCreateTable, onCreateView, onDeleteTable,
}: Props) {
  const [basesOpen, setBasesOpen] = useState(true);
  const [tablesOpen, setTablesOpen] = useState(true);
  const [viewsOpen, setViewsOpen] = useState(true);
  const [hoveredTable, setHoveredTable] = useState<string | null>(null);
  const [showAddView, setShowAddView] = useState(false);

  const currentTables = tables.filter(t => t.baseId === activeBase?.id);

  return (
    <div className="sidebar" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* ── 앱 로고 ── */}
      <div style={{
        height: 44, padding: '0 12px', flexShrink: 0,
        display: 'flex', alignItems: 'center', gap: 8,
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: 6,
          background: 'linear-gradient(135deg,#6366F1,#818CF8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <span style={{ color: 'white', fontWeight: 900, fontSize: 14, letterSpacing: -1 }}>R</span>
        </div>
        <div style={{ lineHeight: 1 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#818CF8', letterSpacing: 1.5, textTransform: 'uppercase' }}>HEY!</div>
          <div style={{ fontSize: 15, fontWeight: 900, color: '#1E1B4B', letterSpacing: -0.5 }}>REI</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>

        {/* ── 베이스 섹션 ── */}
        <SbSection
          label="베이스"
          open={basesOpen}
          onToggle={() => setBasesOpen(v => !v)}
          onAdd={onCreateBase}
        />
        {basesOpen && (
          <div style={{ marginBottom: 4 }}>
            {bases.map(b => (
              <div
                key={b.id}
                className={`sb-item${activeBase?.id === b.id ? ' active' : ''}`}
                onClick={() => onBaseSelect(b)}
              >
                <span style={{ width: 14, height: 14, borderRadius: 3, background: b.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Database size={9} color="white" />
                </span>
                <span className="truncate flex-1">{b.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* ── 테이블 섹션 ── */}
        {activeBase && (
          <>
            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
            <SbSection
              label="테이블"
              open={tablesOpen}
              onToggle={() => setTablesOpen(v => !v)}
              onAdd={onCreateTable}
            />
            {tablesOpen && (
              <div style={{ marginBottom: 4 }}>
                {currentTables.map(t => (
                  <div
                    key={t.id}
                    className={`sb-item${activeTable?.id === t.id ? ' active' : ''}`}
                    style={{ justifyContent: 'space-between' }}
                    onClick={() => onTableSelect(t)}
                    onMouseEnter={() => setHoveredTable(t.id)}
                    onMouseLeave={() => setHoveredTable(null)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <Table2 size={13} style={{ flexShrink: 0 }} />
                      <span className="truncate">{t.name}</span>
                    </div>
                    {hoveredTable === t.id && activeTable?.id !== t.id && (
                      <button
                        onClick={e => { e.stopPropagation(); if (confirm(`"${t.name}" 삭제?`)) onDeleteTable(t.id); }}
                        style={{ padding: 2, borderRadius: 3, color: 'var(--at-red)', background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── 뷰 섹션 ── */}
        {activeTable && (
          <>
            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
            <SbSection
              label="뷰"
              open={viewsOpen}
              onToggle={() => setViewsOpen(v => !v)}
              onAdd={() => setShowAddView(v => !v)}
            />
            {viewsOpen && (
              <div>
                {views.map(v => (
                  <div
                    key={v.id}
                    className={`sb-item${v.id === activeViewId ? ' active' : ''}`}
                    onClick={() => onViewSelect(v.id)}
                  >
                    <span style={{ color: v.id === activeViewId ? 'var(--at-blue)' : 'var(--text-2)', flexShrink: 0 }}>
                      {VIEW_ICONS[v.type]}
                    </span>
                    <span className="truncate flex-1">{v.name}</span>
                    {v.isDefault && (
                      <span style={{ fontSize: 9, color: 'var(--text-3)', background: 'var(--bg)', padding: '1px 4px', borderRadius: 3 }}>기본</span>
                    )}
                  </div>
                ))}

                {/* 뷰 추가 메뉴 */}
                {showAddView && (
                  <div style={{ padding: '4px 8px', display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {(['grid', 'kanban', 'gallery'] as View['type'][]).map(t => (
                      <button
                        key={t}
                        onClick={() => { onCreateView(t); setShowAddView(false); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 7,
                          padding: '5px 8px', borderRadius: 'var(--r-md)',
                          fontSize: 12, cursor: 'pointer', background: 'none',
                          border: 'none', color: 'var(--text-2)',
                          textAlign: 'left', width: '100%',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(0,0,0,.04)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      >
                        {VIEW_ICONS[t]}
                        <span>{VIEW_LABEL[t]} 뷰 추가</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SbSection({ label, open, onToggle, onAdd }: {
  label: string; open: boolean; onToggle: () => void; onAdd: () => void;
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', padding: '3px 8px 3px 6px',
      color: 'var(--text-3)', fontSize: 11, fontWeight: 600,
      textTransform: 'uppercase', letterSpacing: 0.5, userSelect: 'none',
    }}>
      <button onClick={onToggle} style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 'inherit', fontWeight: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit' }}>
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        {label}
      </button>
      <button
        onClick={onAdd}
        style={{ marginLeft: 'auto', padding: 2, borderRadius: 3, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', display: 'flex' }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-3)')}
      >
        <Plus size={12} />
      </button>
    </div>
  );
}
