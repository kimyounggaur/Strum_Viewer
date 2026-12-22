import { useEffect } from 'react';

/**
 * 재생하는 동안 화면이 꺼지지 않게 한다. 연습 중에는 손이 악기에 있어 화면을 만지지 않으므로,
 * 폰이 30초 만에 어두워지면 연습이 끊긴다. 지원하지 않는 브라우저에서는 아무 일도 하지 않는다.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let released = false;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (released) void next.release();
        else sentinel = next;
      } catch {
        // 배터리 절약 모드 등에서 거절될 수 있다
      }
    };
    // 다른 앱에 다녀오면 잠금이 풀리므로 다시 건다
    const onVisible = () => void request();

    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release();
    };
  }, [active]);
}
