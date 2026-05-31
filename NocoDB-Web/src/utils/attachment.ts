import type { AttachmentFile } from '../types';

// ── 이미지 압축 ───────────────────────────────────────────────────────────────
const MAX_PX = 1200;   // 가로/세로 최대 픽셀
const QUALITY = 0.82;  // JPEG 품질 (0~1)

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;
      if (width > MAX_PX || height > MAX_PX) {
        if (width > height) { height = Math.round((height * MAX_PX) / width); width = MAX_PX; }
        else                { width = Math.round((width * MAX_PX) / height); height = MAX_PX; }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);

      // PNG는 JPEG로 변환(투명도 없는 경우), 나머지는 원본 형식 유지
      const outputType = file.type === 'image/png' ? 'image/jpeg' : file.type;
      resolve(canvas.toDataURL(outputType, QUALITY));
    };

    img.onerror = reject;
    img.src = url;
  });
}

// ── File → AttachmentFile ─────────────────────────────────────────────────────
export async function fileToAttachment(file: File): Promise<AttachmentFile> {
  const isImage = file.type.startsWith('image/');
  let dataUrl: string;

  if (isImage) {
    dataUrl = await compressImage(file);
  } else {
    // 이미지가 아닌 파일은 그대로 base64 변환
    dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  return {
    id: crypto.randomUUID(),
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl,
    uploadedAt: new Date().toISOString(),
  };
}

// ── MIME 분류 ─────────────────────────────────────────────────────────────────
export function fileCategory(mimeType: string): 'image' | 'video' | 'pdf' | 'doc' | 'sheet' | 'other' {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'doc';
  if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType.includes('csv')) return 'sheet';
  return 'other';
}

export function fileEmoji(mimeType: string): string {
  const cat = fileCategory(mimeType);
  return { image: '🖼️', video: '🎬', pdf: '📄', doc: '📝', sheet: '📊', other: '📎' }[cat];
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
