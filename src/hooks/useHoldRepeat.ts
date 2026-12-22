import { useCallback, useEffect, useRef } from 'react';

const HOLD_DELAY = 400;
const REPEAT_INTERVAL = 90;

/**
 * 한 번 누르면 한 번, 누르고 있으면 계속 실행되는 버튼(빠르기 −/+).
 * 짧게 누른 것은 click으로만 처리해 키보드·스크린리더에서도 똑같이 동작한다.
 */
export function useHoldRepeat(action: () => void) {
  const actionRef = useRef(action);
  useEffect(() => {
    actionRef.current = action;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeated = useRef(false);

  const stop = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    stop();
    repeated.current = false;
    const repeat = () => {
      repeated.current = true;
      actionRef.current();
      timer.current = setTimeout(repeat, REPEAT_INTERVAL);
    };
    timer.current = setTimeout(repeat, HOLD_DELAY);
  }, [stop]);

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // 길게 눌러 이미 반복했다면 손을 뗄 때 오는 click은 무시한다
    onClick: () => {
      stop();
      if (!repeated.current) actionRef.current();
      repeated.current = false;
    },
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  };
}
