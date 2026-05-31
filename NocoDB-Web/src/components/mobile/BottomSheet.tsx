import { useEffect, useRef, useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** 전체화면에 가까운 높이 (default: auto) */
  fullHeight?: boolean;
}

export function BottomSheet({ open, onClose, title, children, fullHeight }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    } else {
      setAnimate(false);
      const t = setTimeout(() => setVisible(false), 280);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 600,
        background: animate ? 'rgba(0,0,0,.4)' : 'rgba(0,0,0,0)',
        transition: 'background .28s ease',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={sheetRef}
        style={{
          background: 'white',
          borderRadius: '16px 16px 0 0',
          maxHeight: fullHeight ? '92vh' : '80vh',
          display: 'flex', flexDirection: 'column',
          transform: animate ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform .28s cubic-bezier(.32,.72,0,1)',
          boxShadow: '0 -4px 24px rgba(0,0,0,.15)',
        }}
      >
        {/* 드래그 핸들 */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: '#D1D5DB' }} />
        </div>

        {/* 헤더 */}
        {title && (
          <div style={{
            padding: '8px 20px 14px',
            fontWeight: 700, fontSize: 16,
            borderBottom: '1px solid #F0F0F0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            {title}
            <button
              onClick={onClose}
              style={{ width: 28, height: 28, borderRadius: '50%', background: '#F3F4F6', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#6B7280' }}
            >×</button>
          </div>
        )}

        {/* 콘텐츠 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: title ? '12px 0' : '4px 0' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** 바텀시트 액션 아이템 */
export function BSItem({ icon, label, danger, onPress, checked }: {
  icon: string; label: string; danger?: boolean;
  onPress: () => void; checked?: boolean;
}) {
  return (
    <button
      onClick={onPress}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        width: '100%', padding: '14px 20px',
        background: 'none', border: 'none', cursor: 'pointer',
        fontSize: 16, color: danger ? '#EF4444' : '#111827',
        textAlign: 'left',
        WebkitTapHighlightColor: 'transparent',
      }}
      onTouchStart={e => (e.currentTarget.style.background = '#F3F4F6')}
      onTouchEnd={e => { setTimeout(() => (e.currentTarget.style.background = 'none'), 150); }}
    >
      <span style={{ fontSize: 20, width: 28, textAlign: 'center' }}>{icon}</span>
      <span style={{ flex: 1 }}>{label}</span>
      {checked && <span style={{ color: '#2D7FF9', fontSize: 18 }}>✓</span>}
    </button>
  );
}
