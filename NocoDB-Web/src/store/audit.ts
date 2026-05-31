// ── Audit Log ────────────────────────────────────────────────────────────────
// 모든 레코드 변경(생성·수정·삭제)을 localStorage에 영구 기록합니다.

export type AuditAction = 'create' | 'update' | 'delete';

export interface AuditEntry {
  id: string;
  tableId: string;
  recordId: string;
  recordTitle: string;       // 레코드의 primary 필드 값 (표시용)
  fieldId: string | null;    // null = 레코드 전체(생성/삭제)
  fieldName: string | null;
  action: AuditAction;
  oldValue: unknown;
  newValue: unknown;
  timestamp: string;         // ISO 8601
  user: string;              // 현재는 로컬 사용자명 고정
}

const KEY = 'noco_audit';

// ── 저장소 헬퍼 ──────────────────────────────────────────────────────────────

function readAll(): AuditEntry[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); }
  catch { return []; }
}

function writeAll(entries: AuditEntry[]) {
  // 최대 5000건 유지 (오래된 항목부터 제거)
  const trimmed = entries.length > 5000 ? entries.slice(-5000) : entries;
  localStorage.setItem(KEY, JSON.stringify(trimmed));
}

// ── 공개 API ─────────────────────────────────────────────────────────────────

export function addAuditEntry(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
  const full: AuditEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  const all = readAll();
  all.push(full);
  writeAll(all);
  return full;
}

/** 특정 테이블의 전체 이력 */
export function getAuditByTable(tableId: string): AuditEntry[] {
  return readAll()
    .filter(e => e.tableId === tableId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** 특정 필드(컬럼)의 이력 */
export function getAuditByField(tableId: string, fieldId: string): AuditEntry[] {
  return readAll()
    .filter(e => e.tableId === tableId && (e.fieldId === fieldId || (e.action !== 'update' && e.fieldId === null)))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** 특정 레코드의 이력 */
export function getAuditByRecord(tableId: string, recordId: string): AuditEntry[] {
  return readAll()
    .filter(e => e.tableId === tableId && e.recordId === recordId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** 컬럼별 변경 횟수 맵 { fieldId → count } */
export function getFieldChangeCounts(tableId: string): Record<string, number> {
  const counts: Record<string, number> = {};
  readAll()
    .filter(e => e.tableId === tableId && e.fieldId !== null)
    .forEach(e => {
      counts[e.fieldId!] = (counts[e.fieldId!] ?? 0) + 1;
    });
  return counts;
}

/** 셀별 마지막 변경 시각 맵 { `${recordId}:${fieldId}` → timestamp } */
export function getCellLastChanged(tableId: string): Record<string, string> {
  const map: Record<string, string> = {};
  readAll()
    .filter(e => e.tableId === tableId && e.fieldId !== null && e.action === 'update')
    .forEach(e => {
      const key = `${e.recordId}:${e.fieldId}`;
      if (!map[key] || e.timestamp > map[key]) map[key] = e.timestamp;
    });
  return map;
}

/** 전체 이력 삭제 (테이블 단위) */
export function clearAuditByTable(tableId: string) {
  writeAll(readAll().filter(e => e.tableId !== tableId));
}

/** 사람이 읽기 좋은 값 변환 */
export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '(없음)';
  if (typeof value === 'boolean') return value ? '✓ 예' : '✗ 아니오';
  if (Array.isArray(value)) return value.join(', ') || '(없음)';
  return String(value);
}

/** ISO 타임스탬프 → 한국어 상대시간 */
export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return '방금 전';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR');
}

/** ISO 타임스탬프 → 절대 시각 문자열 */
export function absoluteTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** action 한글 레이블 */
export const ACTION_LABEL: Record<AuditAction, string> = {
  create: '생성',
  update: '수정',
  delete: '삭제',
};

export const ACTION_COLOR: Record<AuditAction, string> = {
  create: '#10B981',
  update: '#6366F1',
  delete: '#EF4444',
};
