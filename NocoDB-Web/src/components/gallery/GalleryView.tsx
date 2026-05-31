import type { Field, AppRecord, AttachmentFile } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { fileCategory } from '../../utils/attachment';

interface Props {
  fields: Field[];
  records: AppRecord[];
  onCardClick: (r: AppRecord) => void;
  onAddCard: () => void;
}

/** 레코드에서 첫 번째 이미지 첨부 파일 URL 추출 */
function getCoverImage(record: AppRecord, fields: Field[]): string | null {
  const attachField = fields.find(f => f.type === 'attachment');
  if (!attachField) return null;
  const files = record.data[attachField.id];
  if (!Array.isArray(files) || files.length === 0) return null;
  const img = (files as AttachmentFile[]).find(f => fileCategory(f.mimeType) === 'image');
  return img?.dataUrl ?? null;
}

export function GalleryView({ fields, records, onCardClick, onAddCard }: Props) {
  const titleField = fields.find(f => f.isPrimary) ?? fields[0];
  const extraFields = fields.filter(f => !f.isPrimary && f.type !== 'attachment').slice(0, 3);
  const attachField = fields.find(f => f.type === 'attachment');

  return (
    <div style={{ padding: 20, overflowY: 'auto', height: '100%' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {records.map(r => {
          const coverUrl = getCoverImage(r, fields);
          const attachCount = attachField
            ? ((r.data[attachField.id] as AttachmentFile[] | undefined) ?? []).length
            : 0;

          return (
            <div
              key={r.id}
              className="card"
              style={{ padding: 0, cursor: 'pointer', overflow: 'hidden', transition: 'box-shadow .15s, transform .1s' }}
              onClick={() => onCardClick(r)}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-lg)';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-md)';
                (e.currentTarget as HTMLElement).style.transform = '';
              }}
            >
              {/* 커버 이미지 */}
              <div style={{
                height: 130, position: 'relative', overflow: 'hidden',
                background: coverUrl ? '#000' : 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {coverUrl ? (
                  <img
                    src={coverUrl} alt="커버"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: 36, color: 'var(--primary)', opacity: 0.4 }}>🗂️</span>
                )}

                {/* 첨부 개수 뱃지 */}
                {attachCount > 0 && (
                  <div style={{
                    position: 'absolute', bottom: 7, right: 8,
                    background: 'rgba(0,0,0,.55)', color: 'white',
                    borderRadius: 'var(--radius-round)', padding: '2px 7px',
                    fontSize: 11, fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 3,
                  }}>
                    <span>📎</span> {attachCount}
                  </div>
                )}
              </div>

              {/* 카드 내용 */}
              <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 600, lineHeight: 1.4, marginBottom: 2 }}>
                  {String(r.data[titleField?.id ?? ''] ?? '제목 없음')}
                </div>
                {extraFields.map(f => {
                  const v = r.data[f.id];
                  if (!v) return null;
                  return (
                    <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className="text-xs text-secondary">{f.name}</span>
                      <CellRenderer field={f} value={v} compact />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* 추가 카드 */}
        <div
          style={{
            minHeight: 180, borderRadius: 'var(--radius-lg)',
            border: '2px dashed var(--border)',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', gap: 8, cursor: 'pointer',
            color: 'var(--primary)', transition: 'background .15s',
          }}
          onClick={onAddCard}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#f0f4ff'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
        >
          <span style={{ fontSize: 28 }}>＋</span>
          <span className="text-sm font-semibold">레코드 추가</span>
        </div>
      </div>
    </div>
  );
}
