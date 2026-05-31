import { useRef, useState, useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import type { Field, AttachmentFile } from '../../types';
import { AttachmentInput } from '../form/AttachmentInput';
import { BottomSheet, BSItem } from './BottomSheet';

interface Props {
  fields: Field[];
  initialData: Record<string, unknown>;
  onSave: (data: Record<string, unknown>) => void;
  onClose: () => void;
  isNew?: boolean;
}

export function MobileRecord({ fields, initialData, onSave, onClose, isNew = false }: Props) {
  const [data, setDataState] = useState<Record<string, unknown>>({ ...initialData });
  const dataRef = useRef(data);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeSheet, setActiveSheet] = useState<{ fieldId: string; type: string } | null>(null);

  // 진입 애니메이션
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  }, []);

  const setField = (id: string, val: unknown) => {
    setDataState(prev => {
      const next = { ...prev, [id]: val };
      dataRef.current = next;
      return next;
    });
    setErrors(p => { const n = { ...p }; delete n[id]; return n; });
  };

  const handleSave = () => {
    const snapshot = dataRef.current;
    const errs: Record<string, string> = {};
    fields.forEach(f => {
      if (!f.required) return;
      const v = snapshot[f.id];
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) {
        errs[f.id] = '필수 항목입니다';
      }
    });
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave(snapshot);
  };

  const primaryField = fields.find(f => f.isPrimary);
  const title = primaryField ? String(data[primaryField.id] ?? '') : '';

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      background: 'white',
      display: 'flex', flexDirection: 'column',
      transform: visible ? 'translateX(0)' : 'translateX(100%)',
      transition: 'transform .28s cubic-bezier(.32,.72,0,1)',
    }}>
      {/* 상단 헤더 */}
      <div style={{
        height: 52, padding: '0 6px 0 4px',
        display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: '1px solid #F0F0F0',
        background: 'white', flexShrink: 0,
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}>
        <button
          onClick={onClose}
          style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '8px 10px', background: 'none', border: 'none', cursor: 'pointer', color: '#2D7FF9', fontSize: 15, WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
        >
          <ChevronLeft size={20} style={{ marginRight: -2 }} />
          취소
        </button>

        <span style={{ flex: 1, textAlign: 'center', fontWeight: 600, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: title ? '#111' : '#9CA3AF', padding: '0 8px' }}>
          {title || (isNew ? '새 레코드' : '레코드 편집')}
        </span>

        <button
          onClick={handleSave}
          style={{ padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#2D7FF9', fontSize: 15, fontWeight: 600, WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
        >
          {isNew ? '추가' : '저장'}
        </button>
      </div>

      {/* 필드 목록 */}
      <div style={{ flex: 1, overflowY: 'auto', background: '#F9FAFB', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
        <div style={{ padding: '8px 0' }}>
          {fields.map((f, idx) => (
            <FieldRow
              key={f.id}
              field={f}
              value={data[f.id]}
              error={errors[f.id]}
              onOpenSheet={() => setActiveSheet({ fieldId: f.id, type: f.type })}
              onChange={v => setField(f.id, v)}
              isLast={idx === fields.length - 1}
            />
          ))}
        </div>
        <div style={{ height: 60 }} />
      </div>

      {/* 바텀시트: select */}
      {activeSheet && (() => {
        const f = fields.find(x => x.id === activeSheet.fieldId);
        if (!f) return null;

        if (f.type === 'select') {
          const opts = f.meta.options ?? [];
          const cur = data[f.id];
          return (
            <BottomSheet open title={f.name} onClose={() => setActiveSheet(null)}>
              {Boolean(cur) && (
                <BSItem icon="✕" label="선택 해제" onPress={() => { setField(f.id, null); setActiveSheet(null); }} />
              )}
              {opts.map(o => (
                <BSItem key={o.id} icon="●" label={o.label} checked={String(cur) === o.label}
                  onPress={() => { setField(f.id, o.label); setActiveSheet(null); }} />
              ))}
            </BottomSheet>
          );
        }

        if (f.type === 'multi_select') {
          const opts = f.meta.options ?? [];
          const selected: string[] = Array.isArray(data[f.id]) ? (data[f.id] as string[]) : [];
          return (
            <BottomSheet open title={f.name} onClose={() => setActiveSheet(null)}>
              {opts.map(o => {
                const active = selected.includes(o.label);
                return (
                  <BSItem key={o.id} icon={active ? '☑' : '☐'} label={o.label} checked={active}
                    onPress={() => setField(f.id, active ? selected.filter(s => s !== o.label) : [...selected, o.label])} />
                );
              })}
              <div style={{ padding: '12px 20px', borderTop: '1px solid #F0F0F0' }}>
                <button onClick={() => setActiveSheet(null)} style={{ width: '100%', padding: '13px', background: '#2D7FF9', color: 'white', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>완료</button>
              </div>
            </BottomSheet>
          );
        }

        return null;
      })()}
    </div>
  );
}

// ── 필드 행 ──────────────────────────────────────────────────────────────────
function FieldRow({ field, value, error, onChange, onOpenSheet, isLast }: {
  field: Field;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
  onOpenSheet: () => void;
  isLast: boolean;
}) {
  const FIELD_ICONS: Record<string, string> = {
    text:'T', number:'#', date:'📅', datetime:'🕐', checkbox:'☑',
    select:'▾', multi_select:'☰', url:'🔗', email:'✉', phone:'📞',
    currency:'₩', percent:'%', rating:'★', long_text:'≡', attachment:'📎',
  };

  return (
    <div style={{ background: 'white', borderBottom: isLast ? 'none' : '1px solid #F3F4F6', marginBottom: 1 }}>
      {/* 라벨 */}
      <div style={{ padding: '12px 20px 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 12, color: '#9CA3AF' }}>{FIELD_ICONS[field.type] ?? 'T'}</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#6B7280' }}>{field.name}</span>
        {field.required && <span style={{ color: '#EF4444', fontSize: 11 }}>*</span>}
      </div>

      {/* 입력 */}
      <div style={{ padding: '0 20px 14px' }}>
        <MobileFieldInput field={field} value={value} onChange={onChange} onOpenSheet={onOpenSheet} />
        {error && <div style={{ fontSize: 12, color: '#EF4444', marginTop: 4 }}>{error}</div>}
      </div>
    </div>
  );
}

// ── 모바일 필드 입력 ──────────────────────────────────────────────────────────
function MobileFieldInput({ field, value, onChange, onOpenSheet }: {
  field: Field; value: unknown;
  onChange: (v: unknown) => void; onOpenSheet: () => void;
}) {
  const BASE = {
    width: '100%', fontSize: 15, color: '#111827',
    background: 'transparent', border: 'none',
    borderBottom: '1.5px solid #E5E7EB',
    padding: '8px 0', outline: 'none',
    WebkitAppearance: 'none',
  } as React.CSSProperties;

  switch (field.type) {
    case 'checkbox':
      return (
        <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', paddingTop: 4 }}>
          <div
            onClick={() => onChange(!value)}
            style={{
              width: 24, height: 24, borderRadius: 6,
              border: `2px solid ${value ? '#2D7FF9' : '#D1D5DB'}`,
              background: value ? '#2D7FF9' : 'white',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all .15s',
            }}
          >
            {Boolean(value) && <svg width="13" height="10" viewBox="0 0 13 10" fill="none"><path d="M1 5L5 9L12 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          </div>
          <span style={{ fontSize: 15, color: '#111827' }}>{value ? '예' : '아니오'}</span>
        </label>
      );

    case 'select': {
      const opt = field.meta.options?.find(o => o.label === value);
      return (
        <button
          onClick={onOpenSheet}
          style={{ display: 'flex', alignItems: 'center', width: '100%', background: 'none', border: 'none', borderBottom: '1.5px solid #E5E7EB', padding: '8px 0', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
        >
          {value ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 99, background: (opt?.color ?? '#666') + '20', color: opt?.color ?? '#666', fontSize: 14, fontWeight: 500 }}>
              {String(value)}
            </span>
          ) : (
            <span style={{ fontSize: 15, color: '#9CA3AF' }}>선택...</span>
          )}
          <span style={{ marginLeft: 'auto', color: '#9CA3AF', fontSize: 20 }}>›</span>
        </button>
      );
    }

    case 'multi_select': {
      const selected: string[] = Array.isArray(value) ? (value as string[]) : [];
      return (
        <button
          onClick={onOpenSheet}
          style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, width: '100%', background: 'none', border: 'none', borderBottom: '1.5px solid #E5E7EB', padding: '8px 0', cursor: 'pointer', textAlign: 'left', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
        >
          {selected.length > 0 ? (
            <>
              {selected.map(s => {
                const opt = field.meta.options?.find(o => o.label === s);
                return <span key={s} style={{ padding: '3px 10px', borderRadius: 99, background: (opt?.color ?? '#666') + '20', color: opt?.color ?? '#666', fontSize: 13, fontWeight: 500 }}>{s}</span>;
              })}
            </>
          ) : (
            <span style={{ fontSize: 15, color: '#9CA3AF' }}>선택...</span>
          )}
          <span style={{ marginLeft: 'auto', color: '#9CA3AF', fontSize: 20, flexShrink: 0 }}>›</span>
        </button>
      );
    }

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value ?? 0);
      return (
        <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
          {Array.from({ length: max }, (_, i) => (
            <button key={i}
              onClick={() => onChange(num === i + 1 ? 0 : i + 1)}
              style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: i < num ? '#FCAB40' : '#E5E7EB', padding: 0, WebkitTapHighlightColor: 'transparent', lineHeight: 1 } as React.CSSProperties}
            >★</button>
          ))}
        </div>
      );
    }

    case 'long_text':
      return (
        <textarea
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
          placeholder={`${field.name} 입력...`}
          style={{ ...BASE, borderBottom: 'none', border: '1.5px solid #E5E7EB', borderRadius: 8, padding: '10px 12px', minHeight: 100, resize: 'none', fontSize: 15 } as React.CSSProperties}
        />
      );

    case 'date': case 'datetime':
      return (
        <input
          type={field.type === 'datetime' ? 'datetime-local' : 'date'}
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
          style={{ ...BASE, colorScheme: 'light' } as React.CSSProperties}
        />
      );

    case 'attachment': {
      const files: AttachmentFile[] = Array.isArray(value) ? (value as AttachmentFile[]) : [];
      return <div style={{ paddingTop: 6 }}><AttachmentInput value={files} onChange={v => onChange(v)} /></div>;
    }

    case 'number': case 'currency': case 'percent':
      return (
        <input
          type="number"
          inputMode="numeric"
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          placeholder="0"
          style={BASE}
        />
      );

    default:
      return (
        <input
          type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : field.type === 'phone' ? 'tel' : 'text'}
          inputMode={field.type === 'phone' ? 'tel' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
          placeholder={`${field.name} 입력...`}
          style={BASE}
          autoCorrect="off"
          autoCapitalize={field.type === 'email' || field.type === 'url' ? 'none' : 'sentences'}
        />
      );
  }
}
