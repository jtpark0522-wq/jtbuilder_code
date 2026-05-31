import { useState, useRef, useCallback } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Field, AppRecord } from '../../types';
import { CellRenderer } from '../common/CellRenderer';
import { BottomSheet, BSItem } from './BottomSheet';

const ROW_H = 56;
const SWIPE_THRESHOLD = 72;

interface Props {
  fields: Field[];
  records: AppRecord[];
  onRowTap: (r: AppRecord) => void;
  onAddRecord: () => void;
  onDeleteRecord: (id: string) => void;
}

interface SwipeState { id: string | null; x: number; }

// ── 개별 행 컴포넌트 (Rules of Hooks: 훅은 컴포넌트 최상위에서만) ──────────────
interface RowItemProps {
  record: AppRecord;
  index: number;
  primaryField: Field | undefined;
  subFields: Field[];
  swipe: SwipeState;
  isPointerActive: boolean;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onPointerMove: (e: React.PointerEvent, id: string) => void;
  onPointerUp: (e: React.PointerEvent, id: string, record: AppRecord) => void;
  onPointerCancel: () => void;
  onTap: (record: AppRecord) => void;  // onPointerUp 내부에서 호출됨
  onDeleteClick: (record: AppRecord) => void;
  onLongPress: (record: AppRecord) => void;
}

function RowItem({
  record, index, primaryField, subFields,
  swipe, isPointerActive,
  onPointerDown, onPointerMove, onPointerUp, onPointerCancel,
  onTap: _onTap, onDeleteClick, onLongPress,
}: RowItemProps) {
  // 롱프레스 타이머를 useRef로 관리 (컴포넌트 최상위 → Rules of Hooks 준수)
  const lpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lpMoved  = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    lpMoved.current = false;
    lpTimer.current = setTimeout(() => {
      if (!lpMoved.current) onLongPress(record);
    }, 500);
    onPointerDown(e, record.id);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    lpMoved.current = true;
    if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; }
    onPointerMove(e, record.id);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; }
    onPointerUp(e, record.id, record);
  };

  const handlePointerCancel = () => {
    if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; }
    onPointerCancel();
  };

  const isOpen = swipe.id === record.id && swipe.x <= -SWIPE_THRESHOLD / 2;

  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderBottom: '1px solid #F3F4F6' }}>
      {/* 삭제 버튼 (스와이프 노출) */}
      <div
        style={{
          position: 'absolute', top: 0, right: 0, bottom: 0,
          width: SWIPE_THRESHOLD, background: '#EF4444',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}
        onClick={e => { e.stopPropagation(); onDeleteClick(record); }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <span style={{ color: 'white', fontSize: 20 }}>🗑</span>
          <span style={{ color: 'white', fontSize: 10, fontWeight: 600 }}>삭제</span>
        </div>
      </div>

      {/* 행 본체 */}
      <div
        style={{
          display: 'flex', alignItems: 'center',
          minHeight: ROW_H, padding: '10px 16px', gap: 12,
          background: isOpen ? '#FFF5F5' : 'white',
          transform: `translateX(${swipe.id === record.id ? swipe.x : 0}px)`,
          transition: isPointerActive ? 'none' : 'transform .22s cubic-bezier(.32,.72,0,1), background .15s',
          cursor: 'pointer', touchAction: 'pan-y',
          WebkitUserSelect: 'none', userSelect: 'none',
        } as React.CSSProperties}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <span style={{ fontSize: 12, color: '#D1D5DB', minWidth: 22, textAlign: 'right', flexShrink: 0 }}>
          {index + 1}
        </span>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {String(record.data[primaryField?.id ?? ''] ?? '(제목 없음)')}
          </div>
          {subFields.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
              {subFields.map(f => {
                const v = record.data[f.id];
                if (v === undefined || v === null || v === '') return null;
                return (
                  <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: 11, color: '#9CA3AF' }}>{f.name}</span>
                    <div style={{ fontSize: 12 }}>
                      <CellRenderer field={f} value={v} compact />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ChevronRight size={16} style={{ color: '#D1D5DB', flexShrink: 0 }} />
      </div>
    </div>
  );
}

// ── MobileGrid 본체 ───────────────────────────────────────────────────────────
export function MobileGrid({ fields, records, onRowTap, onAddRecord, onDeleteRecord }: Props) {
  const primaryField = fields.find(f => f.isPrimary) ?? fields[0];
  const subFields = fields.filter(f => !f.isPrimary && f.type !== 'attachment').slice(0, 2);

  const [swipe, setSwipe] = useState<SwipeState>({ id: null, x: 0 });
  const [actionRow, setActionRow] = useState<AppRecord | null>(null);

  const startX = useRef(0);
  const startY = useRef(0);
  const activeId = useRef<string | null>(null);
  const isPointerDown = useRef(false);

  const closeSwipe = useCallback(() => setSwipe({ id: null, x: 0 }), []);

  const handlePointerDown = useCallback((e: React.PointerEvent, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    startY.current = e.clientY;
    activeId.current = id;
    isPointerDown.current = true;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent, id: string) => {
    if (!isPointerDown.current || activeId.current !== id) return;
    const dx = e.clientX - startX.current;
    const dy = e.clientY - startY.current;
    if (Math.abs(dy) > Math.abs(dx) + 5) return;
    if (dx < 0) setSwipe({ id, x: Math.max(dx, -SWIPE_THRESHOLD - 8) });
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent, id: string, record: AppRecord) => {
    isPointerDown.current = false;
    activeId.current = null;

    const movedX = Math.abs(e.clientX - startX.current);

    if (swipe.id === id) {
      if (movedX < 6) {
        // 탭: 스와이프 열려있으면 닫기, 아니면 row 열기
        if (swipe.x < -SWIPE_THRESHOLD / 2) {
          closeSwipe();
        } else {
          onRowTap(record);
        }
      } else {
        // 스와이프 끝: 임계값 넘으면 고정, 아니면 닫기
        if (swipe.x < -SWIPE_THRESHOLD / 2) {
          setSwipe({ id, x: -SWIPE_THRESHOLD });
        } else {
          closeSwipe();
        }
      }
    } else {
      // 다른 행 스와이프 닫기
      if (swipe.id) { closeSwipe(); return; }
      if (movedX < 6) onRowTap(record);
    }
  }, [swipe, closeSwipe, onRowTap]);

  const handlePointerCancel = useCallback(() => {
    isPointerDown.current = false;
    closeSwipe();
  }, [closeSwipe]);

  const handleDeleteClick = useCallback((record: AppRecord) => {
    // 스와이프 삭제 버튼: 바로 삭제
    onDeleteRecord(record.id);
    closeSwipe();
  }, [onDeleteRecord, closeSwipe]);

  const handleLongPress = useCallback((record: AppRecord) => {
    closeSwipe();
    setActionRow(record);
  }, [closeSwipe]);

  return (
    <div
      style={{ flex: 1, overflowY: 'auto', background: 'white' }}
      onClick={() => { if (swipe.id) closeSwipe(); }}
    >
      {records.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '55vh', gap: 14, color: '#9CA3AF' }}>
          <div style={{ fontSize: 52, opacity: 0.4 }}>📋</div>
          <div style={{ fontSize: 16, fontWeight: 500, color: '#374151' }}>레코드가 없습니다</div>
          <button onClick={onAddRecord}
            style={{ padding: '11px 24px', background: '#2D7FF9', color: 'white', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 10px rgba(45,127,249,.35)' }}>
            + 레코드 추가
          </button>
        </div>
      ) : (
        <>
          {records.map((record, idx) => (
            <RowItem
              key={record.id}
              record={record}
              index={idx}
              primaryField={primaryField}
              subFields={subFields}
              swipe={swipe}
              isPointerActive={isPointerDown.current}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onTap={onRowTap}
              onDeleteClick={handleDeleteClick}
              onLongPress={handleLongPress}
            />
          ))}
          <div style={{ height: 90 }} />
        </>
      )}

      {/* FAB */}
      <button
        onClick={onAddRecord}
        style={{
          position: 'fixed', bottom: 70, right: 18,
          width: 54, height: 54, borderRadius: '50%',
          background: '#2D7FF9', color: 'white',
          border: 'none', cursor: 'pointer',
          fontSize: 28, lineHeight: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 18px rgba(45,127,249,.45)',
          zIndex: 50,
          transition: 'transform .1s',
        }}
        onPointerDown={e => (e.currentTarget.style.transform = 'scale(.92)')}
        onPointerUp={e => (e.currentTarget.style.transform = '')}
      >
        +
      </button>

      {/* 롱프레스 액션 시트 */}
      <BottomSheet open={!!actionRow} onClose={() => setActionRow(null)}>
        <BSItem icon="✏️" label="레코드 열기 / 편집"
          onPress={() => { if (actionRow) onRowTap(actionRow); setActionRow(null); }} />
        <BSItem icon="🗑" label="삭제" danger
          onPress={() => {
            if (actionRow) {
              onDeleteRecord(actionRow.id);
              setActionRow(null);
            }
          }} />
      </BottomSheet>
    </div>
  );
}
