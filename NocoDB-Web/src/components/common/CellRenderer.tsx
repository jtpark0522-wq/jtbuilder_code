import type { Field, AttachmentFile } from '../../types';
import { Badge } from './Badge';
import { fileCategory, fileEmoji, formatFileSize } from '../../utils/attachment';

interface Props { field: Field; value: unknown; compact?: boolean; }

export function CellRenderer({ field, value, compact = false }: Props) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-disabled italic">—</span>;
  }

  switch (field.type) {
    case 'checkbox':
      return (
        <input type="checkbox" checked={Boolean(value)} readOnly
          style={{ accentColor: 'var(--primary)', width: 16, height: 16 }} />
      );

    case 'select': {
      const opt = field.meta.options?.find(o => o.label === value);
      return <Badge label={String(value)} color={opt?.color} size={compact ? 'sm' : 'md'} />;
    }

    case 'multi_select': {
      const vals = Array.isArray(value) ? value as string[] : String(value).split(',').map(v => v.trim());
      return (
        <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
          {vals.slice(0, compact ? 2 : 5).map((v, i) => {
            const opt = field.meta.options?.find(o => o.label === v);
            return <Badge key={i} label={v} color={opt?.color} size="sm" />;
          })}
          {vals.length > (compact ? 2 : 5) && <span className="text-xs text-secondary">+{vals.length - (compact ? 2 : 5)}</span>}
        </div>
      );
    }

    case 'rating': {
      const max = field.meta.maxRating ?? 5;
      const num = Number(value);
      return (
        <div className="flex gap-1">
          {Array.from({ length: max }, (_, i) => (
            <span key={i} style={{ color: i < num ? '#F59E0B' : 'var(--border)', fontSize: 14 }}>★</span>
          ))}
        </div>
      );
    }

    case 'url':
      return <a href={String(value)} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>{String(value)}</a>;

    case 'long_text':
      return <span style={{ whiteSpace: 'pre-wrap', WebkitLineClamp: compact ? 2 : 4, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{String(value)}</span>;

    case 'number': case 'currency': case 'percent': {
      const prefix = field.type === 'currency' ? (field.meta.currencySymbol ?? '₩') : '';
      const suffix = field.type === 'percent' ? '%' : '';
      return <span>{prefix}{Number(value).toLocaleString()}{suffix}</span>;
    }

    case 'date': case 'datetime':
      try { return <span>{new Date(String(value)).toLocaleDateString('ko-KR')}</span>; }
      catch { return <span>{String(value)}</span>; }

    // ── 첨부파일 ──────────────────────────────────────────────────────────────
    case 'attachment': {
      if (!Array.isArray(value) || value.length === 0) {
        return <span className="text-disabled italic">—</span>;
      }

      const files = value as AttachmentFile[];
      const MAX_PREVIEW = compact ? 3 : 5;
      const shown = files.slice(0, MAX_PREVIEW);
      const rest = files.length - MAX_PREVIEW;

      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap', overflow: 'hidden' }}>
          {shown.map(f => {
            const isImage = fileCategory(f.mimeType) === 'image';
            return (
              <div
                key={f.id}
                title={`${f.name} (${formatFileSize(f.size)})`}
                style={{
                  width: compact ? 24 : 28,
                  height: compact ? 24 : 28,
                  borderRadius: 4,
                  overflow: 'hidden',
                  flexShrink: 0,
                  border: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isImage ? 'transparent' : '#f0f4ff',
                  fontSize: compact ? 12 : 14,
                }}
              >
                {isImage
                  ? <img src={f.dataUrl} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span>{fileEmoji(f.mimeType)}</span>
                }
              </div>
            );
          })}

          {rest > 0 && (
            <span style={{
              fontSize: 11, fontWeight: 600, color: 'var(--primary)',
              background: '#6366f112', borderRadius: 'var(--radius-round)',
              padding: '1px 6px', flexShrink: 0,
            }}>
              +{rest}
            </span>
          )}
        </div>
      );
    }

    default:
      return <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(value)}</span>;
  }
}
