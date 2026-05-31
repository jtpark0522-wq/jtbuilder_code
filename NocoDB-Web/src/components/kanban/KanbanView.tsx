import { useMemo } from 'react';
import type { Field, AppRecord } from '../../types';
import { CellRenderer } from '../common/CellRenderer';

interface Props {
  fields: Field[];
  records: AppRecord[];
  groupByFieldId: string;
  onCardClick: (r: AppRecord) => void;
  onAddCard: (groupVal: string) => void;
}

export function KanbanView({ fields, records, groupByFieldId, onCardClick, onAddCard }: Props) {
  const groupField = fields.find(f => f.id === groupByFieldId);
  const titleField = fields.find(f => f.isPrimary) ?? fields[0];
  const extraFields = fields.filter(f => !f.isPrimary && f.id !== groupByFieldId).slice(0, 3);

  const groups = useMemo(() => {
    const opts = groupField?.meta?.options ?? [];
    const map: Record<string, AppRecord[]> = { '미분류': [] };
    opts.forEach(o => { map[o.label] = []; });
    records.forEach(r => {
      const v = String(r.data[groupByFieldId] ?? '');
      if (v && map[v] !== undefined) map[v].push(r);
      else map['미분류'].push(r);
    });
    return [
      ...opts.map(o => ({ label: o.label, color: o.color, records: map[o.label] ?? [] })),
      { label: '미분류', color: '#9CA3AF', records: map['미분류'] },
    ];
  }, [records, groupByFieldId, groupField]);

  return (
    <div style={{ display: 'flex', gap: 16, padding: 16, overflowX: 'auto', height: '100%', alignItems: 'flex-start' }}>
      {groups.map(g => (
        <div key={g.label} style={{ width: 280, flexShrink: 0, background: 'var(--bg)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', maxHeight: 'calc(100vh - 120px)' }}>
          {/* Column header */}
          <div style={{ padding: '12px 14px', background: 'white', borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0', borderTop: `3px solid ${g.color}`, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: g.color, flexShrink: 0 }} />
            <span className="font-semibold flex-1 truncate">{g.label}</span>
            <span style={{ background: 'var(--border)', borderRadius: 'var(--radius-round)', padding: '1px 7px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{g.records.length}</span>
          </div>

          {/* Cards */}
          <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', flex: 1 }}>
            {g.records.map(r => (
              <div key={r.id} className="card"
                style={{ padding: 12, cursor: 'pointer', transition: 'box-shadow .15s, transform .1s' }}
                onClick={() => onCardClick(r)}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-lg)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-md)'; (e.currentTarget as HTMLElement).style.transform = ''; }}
              >
                <div style={{ fontWeight: 600, marginBottom: 8, lineHeight: 1.4 }}>
                  {String(r.data[titleField?.id ?? ''] ?? '제목 없음')}
                </div>
                {extraFields.map(f => {
                  const v = r.data[f.id];
                  if (!v) return null;
                  return (
                    <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <span className="text-xs text-secondary" style={{ minWidth: 50 }}>{f.name}</span>
                      <CellRenderer field={f} value={v} compact />
                    </div>
                  );
                })}
              </div>
            ))}

            <button
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 10px', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border)', color: 'var(--text-secondary)', fontSize: 13, background: 'transparent', cursor: 'pointer', justifyContent: 'center', transition: 'background .15s' }}
              onClick={() => onAddCard(g.label)}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'white'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              + 카드 추가
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
