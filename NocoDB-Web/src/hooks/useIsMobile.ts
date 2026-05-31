import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * 뷰포트 너비로 모바일 감지.
 * Chrome DevTools 기기 모드(Toggle device toolbar) 전환도 즉시 반응.
 */
export function useIsMobile(breakpoint = 768): boolean {
  const getMatch = () =>
    window.matchMedia(`(max-width: ${breakpoint - 1}px)`).matches;

  const [isMobile, setIsMobile] = useState(getMatch);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handler);

    // DevTools resize 이벤트도 감지 (일부 브라우저에서 matchMedia만으론 부족)
    const onResize = () => setIsMobile(getMatch());
    window.addEventListener('resize', onResize);

    return () => {
      mq.removeEventListener('change', handler);
      window.removeEventListener('resize', onResize);
    };
  }, [breakpoint]);

  return isMobile;
}

/**
 * 롱프레스 훅 — 모바일 터치 & DevTools 터치 에뮬레이션 모두 지원.
 * delay ms(기본 500ms) 이상 터치 유지 시 콜백 호출.
 */
export function useLongPress(
  onLongPress: () => void,
  delay = 500,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const movedRef = useRef(false);

  const start = useCallback((_e: React.TouchEvent | React.MouseEvent) => {
    movedRef.current = false;
    timerRef.current = setTimeout(() => {
      if (!movedRef.current) onLongPress();
    }, delay);
  }, [onLongPress, delay]);

  const cancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const move = useCallback(() => {
    movedRef.current = true;
    cancel();
  }, [cancel]);

  return {
    onTouchStart: start,
    onTouchMove: move,
    onTouchEnd: cancel,
    onTouchCancel: cancel,
    // DevTools 마우스 에뮬레이션용
    onMouseDown: start,
    onMouseMove: move,
    onMouseUp: cancel,
    onMouseLeave: cancel,
  };
}
