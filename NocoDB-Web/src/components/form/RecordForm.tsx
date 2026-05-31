import { useRef, useState } from 'react';
import type { Field, AttachmentFile } from '../../types';
import { AttachmentInput } from './AttachmentInput';

interface Props {
  fields: Field[];
  initialData?: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => void;
  onClose: () => void;
  isEditing?: boolean;
}

export function RecordForm({ fields, initialData = {}, onSubmit, onClose, isEditing = false }: Props) {
  // useRef로 항상 최신 data를 참조 (stale closure 방지)
  const [data, setDataState] = useState<Record<string, unknown>>(() => ({ ...initialData }));
  const dataRef = useRef(data);

  const setData = (updater: (prev: Record<string, unknown>) => Record<string, unknown>) => {
    setDataState(prev => {
      const next = updater(prev);
      dataRef.current = next;    // ref도 동기 업데이트
      return next;
    });
  };

  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (id: string, val: unknown) => {
    setData(p => ({ ...p, [id]: val }));
    setErrors(p => { const n = { ...p }; delete n[id]; return n; });
  };

  const handleSubmit = () => {
    const snapshot = dataRef.current;          // 항상 최신 data 사용
    const errs: Record<string, string> = {};
    fields.forEach(f => {
      if (!f.required) return;
      const v = snapshot[f.id];
      const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
      if (empty) errs[f.id] = '필수 항목입니다';
    });
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onSubmit(snapshot);
  };

  const primaryField = fields.find(f => f.isPrimary);
  const title = primaryField ? String(data[primaryField.id] ?? '') : '';

  return (
    <>
      {/* 반투명 백드롭 */}
      <div
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.2)', zIndex: 199 }}
        onClick={onClose}
      />
      {/* 슬라이드 패널 */}
      <div className="slide-panel" style={{ zIndex: 200 }}>
        {/* 헤더 */}
        <div style={{
          height: 52, padding: '0 20px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
          background: 'white',
        }}>
          <button
            onClick={onClose}
            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 'var(--r-md)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', fontSize: 13 }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            ✕ 닫기
          </button>
          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
          <span style={{ fontWeight: 600, fontSize: 14, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: title ? 'var(--text)' : 'var(--text-3)' }}>
            {title || (isEditing ? '레코드 편집' : '새 레코드')}
          </span>
          <button className="btn btn-primary btn-sm" onClick={handleSubmit}>
            {isEditing ? '저장' : '추가'}
          </button>
        </div>

        {/* 필드 목록 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {fields.map(f => (
            <div key={f.id}>
              <label style={{
                fontSize: 11, fontWeight: 600, color: 'var(--text-2)',
                display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6,
              }}>
                <span style={{ opacity: 0.6 }}>{fieldTypeIcon(f.type)}</span>
                {f.name}
                {f.required && <span style={{ color: 'var(--at-red)' }}>*</span>}
              </label>
              <FieldInput field={f} value={data[f.id]} onChange={val => setField(f.id, val)} />
              {errors[f.id] && (
                <div style={{ fontSize: 11, color: 'var(--at-red)', marginTop: 4 }}>{errors[f.id]}</div>
              )}
            </div>
          ))}
          <div style={{ height: 40 }} />
        </div>
      </div>
    </>
  );
}

// ── 필드 타입별 입력 컴포넌트 ─────────────────────────────────────────────────

interface FieldInputProps {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
}

function FieldInput({ field, value, onChange }: FieldInputProps) {
  switch (field.type) {

    case 'checkbox':
      return (
        <label className="flex items-center gap-2" style={{ cursor: 'pointer', userSelect: 'none' }}>
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={e => onChange(e.target.checked)}
            style={{ accentColor: 'var(--primary)', width: 18, height: 18 }}
          />
          <span style={{ fontSize: 13 }}>{value ? '✅ 예' : '⬜ 아니오'}</span>
        </label>
      );

    case 'long_text':
      return (
        <textarea
          className="form-input form-textarea"
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
          placeholder={`${field.name} 입력...`}
        />
      );

    case 'number': case 'currency': case 'percent':
      return (
        <input
          type="number"
          className="form-input"
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          placeholder="0"
        />
      );

    case 'date': case 'datetime':
      return (
        <input
          type={field.type === 'datetime' ? 'datetime-local' : 'date'}
          className="form-input"
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
        />
      );

    case 'select': {
      const opts = field.meta.options ?? [];
      return (
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {opts.map(o => (
            <button
              key={o.id}
              style={{
                padding: '5px 13px', borderRadius: 'var(--radius-round)',
                border: `1.5px solid ${o.color}`,
                background: value === o.label ? o.color + '25' : 'transparent',
                color: o.color, fontWeight: 600, fontSize: 12,
                cursor: 'pointer', transition: 'background .12s',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
              onClick={() => onChange(value === o.label ? null : o.label)}
            >
              {value === o.label && <span>✓</span>}
              {o.label}
            </button>
          ))}
        </div>
      );
    }

    case 'multi_select': {
      const opts = field.meta.options ?? [];
      const selected: string[] = Array.isArray(value) ? (value as string[]) : (value ? [String(value)] : []);
      return (
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {opts.map(o => {
            const active = selected.includes(o.label);
            return (
              <button
                key={o.id}
                style={{
                  padding: '5px 13px', borderRadius: 'var(--radius-round)',
                  border: `1.5px solid ${o.color}`,
                  background: active ? o.color + '25' : 'transparent',
                  color: o.color, fontWeight: 600, fontSize: 12,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
                }}
                onClick={() =>
                  onChange(active ? selected.filter(s => s !== o.label) : [...selected, o.label])
                }
              >
                {active && <span>✓</span>}
                {o.label}
              </button>
            );
          })}
        </div>
      );
    }

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value ?? 0);
      return (
        <div className="flex gap-1">
          {Array.from({ length: max }, (_, i) => (
            <button
              key={i}
              style={{
                fontSize: 26, color: i < num ? '#F59E0B' : 'var(--border)',
                background: 'none', border: 'none', cursor: 'pointer',
                transition: 'color .1s', padding: '0 2px',
              }}
              onClick={() => onChange(num === i + 1 ? 0 : i + 1)}  // 같은 별 클릭 시 초기화
            >★</button>
          ))}
        </div>
      );
    }

    // ── 첨부파일 ── 타입 명시적 처리
    case 'attachment': {
      const files: AttachmentFile[] = Array.isArray(value)
        ? (value as AttachmentFile[])
        : [];

      // AttachmentInput의 onChange 타입에 맞게 래핑
      const handleAttachChange = (newFiles: AttachmentFile[]) => {
        onChange(newFiles);
      };

      return <AttachmentInput value={files} onChange={handleAttachChange} />;
    }

    default:
      return (
        <input
          className="form-input"
          value={String(value ?? '')}
          onChange={e => onChange(e.target.value)}
          type={
            field.type === 'email' ? 'email' :
            field.type === 'url' ? 'url' :
            field.type === 'phone' ? 'tel' : 'text'
          }
          placeholder={`${field.name} 입력...`}
        />
      );
  }
}

// ── 필드 타입 아이콘 ──────────────────────────────────────────────────────────
function fieldTypeIcon(type: string): string {
  const m: Record<string, string> = {
    text: 'T', number: '#', date: '📅', datetime: '🕐', checkbox: '☑',
    select: '▾', multi_select: '☰', url: '🔗', email: '✉', phone: '📞',
    currency: '₩', percent: '%', rating: '★', long_text: '≡', attachment: '📎',
  };
  return m[type] ?? '';
}
