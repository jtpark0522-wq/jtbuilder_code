import { useRef, useState } from 'react';
import type { AttachmentFile } from '../../types';
import { fileToAttachment, fileCategory, fileEmoji, formatFileSize } from '../../utils/attachment';

interface Props {
  value: AttachmentFile[];
  onChange: (files: AttachmentFile[]) => void;
}

// ── 라이트박스 ────────────────────────────────────────────────────────────────
function Lightbox({ files, startIndex, onClose }: {
  files: AttachmentFile[];
  startIndex: number;
  onClose: () => void;
}) {
  const [cur, setCur] = useState(startIndex);
  const file = files[cur];

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 3000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
      onClick={onClose}
    >
      <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 20, color: 'white', fontSize: 32, background: 'none', border: 'none', cursor: 'pointer' }}>×</button>

      {files.length > 1 && cur > 0 && (
        <button onClick={e => { e.stopPropagation(); setCur(c => c - 1); }}
          style={{ position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)', color: 'white', fontSize: 48, background: 'none', border: 'none', cursor: 'pointer' }}>‹</button>
      )}
      {files.length > 1 && cur < files.length - 1 && (
        <button onClick={e => { e.stopPropagation(); setCur(c => c + 1); }}
          style={{ position: 'absolute', right: 20, top: '50%', transform: 'translateY(-50%)', color: 'white', fontSize: 48, background: 'none', border: 'none', cursor: 'pointer' }}>›</button>
      )}

      <img src={file.dataUrl} alt={file.name} onClick={e => e.stopPropagation()}
        style={{ maxWidth: '88vw', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 8px 40px rgba(0,0,0,.6)' }} />

      <div style={{ marginTop: 12, color: 'rgba(255,255,255,.7)', fontSize: 13, textAlign: 'center' }}>
        <div style={{ fontWeight: 600 }}>{file.name}</div>
        <div style={{ fontSize: 11, marginTop: 3, color: 'rgba(255,255,255,.4)' }}>
          {formatFileSize(file.size)} · {cur + 1} / {files.length}
        </div>
      </div>
    </div>
  );
}

// ── 파일 카드 ─────────────────────────────────────────────────────────────────
function FileCard({ file, onDelete, onPreview }: {
  file: AttachmentFile;
  onDelete: () => void;
  onPreview: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const isImage = fileCategory(file.mimeType) === 'image';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative', borderRadius: 10,
        border: `2px solid ${hovered ? 'var(--primary)' : 'var(--border)'}`,
        overflow: 'hidden', background: 'white',
        transition: 'border-color .15s, box-shadow .15s',
        boxShadow: hovered ? 'var(--shadow-md)' : 'none',
        cursor: isImage ? 'zoom-in' : 'default',
      }}
    >
      {/* 썸네일 or 아이콘 */}
      <div
        style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: isImage ? '#111' : 'linear-gradient(135deg,#e0e7ff,#c7d2fe)', position: 'relative' }}
        onClick={() => isImage && onPreview()}
      >
        {isImage ? (
          <img src={file.dataUrl} alt={file.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: hovered ? 0.85 : 1, transition: 'opacity .15s' }} />
        ) : (
          <span style={{ fontSize: 40 }}>{fileEmoji(file.mimeType)}</span>
        )}
        {isImage && hovered && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.25)' }}>
            <span style={{ fontSize: 22, color: 'white' }}>🔍</span>
          </div>
        )}
      </div>

      {/* 파일명 + 크기 */}
      <div style={{ padding: '6px 8px' }}>
        <div style={{ fontSize: 11, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={file.name}>
          {file.name}
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-disabled)', marginTop: 1 }}>
          {formatFileSize(file.size)}
        </div>
      </div>

      {/* 삭제 버튼 */}
      <button
        onClick={e => { e.stopPropagation(); onDelete(); }}
        style={{
          position: 'absolute', top: 5, right: 5,
          width: 22, height: 22, borderRadius: '50%',
          background: 'rgba(0,0,0,.65)', color: 'white',
          border: 'none', cursor: 'pointer', fontSize: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: hovered ? 1 : 0, transition: 'opacity .15s',
          fontWeight: 700,
        }}
      >×</button>
    </div>
  );
}

// ── 본체 ──────────────────────────────────────────────────────────────────────
export function AttachmentInput({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const imageFiles = value.filter(f => fileCategory(f.mimeType) === 'image');

  const addFiles = async (fileList: FileList | File[]) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const converted = await Promise.all(Array.from(fileList).map(fileToAttachment));
      const next = [...value, ...converted];
      onChange(next);                       // ← 부모 state 즉시 업데이트
    } catch (err) {
      console.error('파일 변환 오류:', err);
      alert('파일을 처리하는 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';    // 같은 파일 재선택 허용
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const handleDelete = (id: string) => {
    onChange(value.filter(f => f.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

      {/* 첨부된 파일 그리드 */}
      {value.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 10 }}>
          {value.map((f) => {
            const imgIndex = imageFiles.findIndex(img => img.id === f.id);
            return (
              <FileCard
                key={f.id}
                file={f}
                onDelete={() => handleDelete(f.id)}
                onPreview={() => imgIndex >= 0 && setLightboxIdx(imgIndex)}
              />
            );
          })}
        </div>
      )}

      {/* 업로드 영역 */}
      <div style={{ display: 'flex', gap: 8 }}>
        {/* 드래그&드롭 + 클릭 */}
        <div
          onClick={() => !uploading && inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          style={{
            flex: 1, border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 12, padding: '18px 12px', textAlign: 'center',
            cursor: uploading ? 'wait' : 'pointer',
            background: dragging ? '#eef2ff' : 'var(--surface-variant)',
            transition: 'all .15s',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7,
          }}
        >
          {uploading ? (
            <>
              <span style={{ fontSize: 28 }}>⏳</span>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
                업로드 중…
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-disabled)' }}>
                이미지는 자동으로 압축됩니다
              </span>
            </>
          ) : (
            <>
              <span style={{ fontSize: 30 }}>{dragging ? '📂' : '📁'}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: dragging ? 'var(--primary)' : 'var(--text-secondary)' }}>
                {dragging ? '여기에 놓으세요!' : '클릭하거나 파일을 끌어다 놓기'}
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-disabled)' }}>
                이미지 (JPG·PNG·GIF·WEBP) · PDF · 문서 · 기타 파일
              </span>
            </>
          )}
        </div>

        {/* 카메라 촬영 버튼 */}
        <button
          type="button"
          disabled={uploading}
          onClick={() => cameraRef.current?.click()}
          title="카메라로 직접 촬영"
          style={{
            width: 76, borderRadius: 12,
            border: '2px dashed var(--border)',
            background: 'var(--surface-variant)',
            cursor: uploading ? 'wait' : 'pointer',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 5, color: 'var(--text-secondary)',
            transition: 'all .15s', opacity: uploading ? 0.5 : 1,
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLButtonElement;
            el.style.background = '#eef2ff';
            el.style.borderColor = 'var(--primary)';
            el.style.color = 'var(--primary)';
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLButtonElement;
            el.style.background = 'var(--surface-variant)';
            el.style.borderColor = 'var(--border)';
            el.style.color = 'var(--text-secondary)';
          }}
        >
          <span style={{ fontSize: 24 }}>📷</span>
          <span style={{ fontSize: 10, fontWeight: 700 }}>카메라</span>
        </button>
      </div>

      {/* 통계 + 전체 삭제 */}
      {value.length > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          fontSize: 11, color: 'var(--text-disabled)',
          borderTop: '1px solid var(--border)', paddingTop: 6,
        }}>
          <span>
            📎 총 {value.length}개 ({imageFiles.length}개 이미지)
          </span>
          <button
            style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
            onClick={() => { if (confirm('모든 첨부파일을 삭제하시겠습니까?')) onChange([]); }}
          >전체 삭제</button>
        </div>
      )}

      {/* 숨겨진 input들 */}
      <input ref={inputRef} type="file" multiple
        accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
        style={{ display: 'none' }} onChange={handleInputChange} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment"
        style={{ display: 'none' }} onChange={handleInputChange} />

      {/* 라이트박스 */}
      {lightboxIdx !== null && imageFiles.length > 0 && (
        <Lightbox files={imageFiles} startIndex={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}
    </div>
  );
}
