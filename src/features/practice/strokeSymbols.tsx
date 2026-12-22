import type { Stroke } from '../../data/strumTypes';
import { cx } from '../../lib/cx';

/** 화면의 화살표. 칸 크기에 맞춰 늘어난다. */
export function StrokeArrow({ dir, className }: { dir: 'down' | 'up'; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 46"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {dir === 'down' ? <path d="M12 4v36M3 30l9 11 9-11" /> : <path d="M12 42V6M3 16l9-11 9 11" />}
    </svg>
  );
}

/** 악보에 인쇄된 기호 (다운 ⊓, 업 V, 악센트 >) */
export function PrintedSymbol({ kind }: { kind: 'down' | 'up' | 'accent' }) {
  if (kind === 'down') {
    return (
      <svg viewBox="0 0 16 15" className="h-[15px] w-4" aria-hidden="true">
        <path d="M1.5 14.5V3h13v11.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M.6.5h14.8v5H.6z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'up' ? <path d="M3.5 1.5L8 14.5l4.5-13" /> : <path d="M2.5 3l11 5-11 5" />}
    </svg>
  );
}

type StrokeTileProps = {
  stroke: Stroke | null;
  /** 지금 소리 나는 칸 */
  now: boolean;
  className?: string;
  arrowClassName?: string;
};

/**
 * 스트로크 한 칸. 다운은 꽉 찬 색, 업은 테두리만 있는 흰 칸이라
 * 화살표를 자세히 보지 않아도 멀리서 구분된다. 지금 칸만 주황색이다.
 */
export function StrokeTile({ stroke, now, className, arrowClassName }: StrokeTileProps) {
  const silent = !stroke || stroke.tie || stroke.dir === 'rest';
  const look = now
    ? silent
      ? 'bg-now-soft text-now-deep'
      : 'bg-now text-white'
    : !stroke || stroke.dir === 'rest'
      ? 'bg-slate-100 text-slate-500'
      : stroke.tie
        ? 'border-2 border-dashed border-slate-400 bg-white text-slate-500'
        : stroke.dir === 'down'
          ? 'bg-brand text-white'
          : 'bg-white text-brand shadow-[inset_0_0_0_2.5px_#0f766e]';

  // 화살표는 칸 크기를 정하지 않는다(absolute). 그래야 화면이 낮을 때 줄이 함께 줄어든다.
  return (
    <div
      className={cx(
        'relative min-w-0 overflow-hidden transition-colors duration-75',
        look,
        className,
      )}
    >
      <span
        className={cx(
          'absolute inset-0 grid place-items-center',
          (stroke?.accent || stroke?.staccato) && 'top-[24%]', // 위에 악센트·점 자리를 낸다
        )}
      >
        {stroke && (stroke.dir === 'down' || stroke.dir === 'up') ? (
          <StrokeArrow dir={stroke.dir} className={arrowClassName} />
        ) : stroke?.dir === 'mute' ? (
          <span className="text-lg font-extrabold">×</span>
        ) : (
          <span className="h-2 w-2 rounded-full bg-current" />
        )}
      </span>
      {stroke?.accent ? (
        <svg
          viewBox="0 0 14 10"
          className="absolute left-1/2 top-[9%] h-[15%] max-h-4 min-h-2.5 -translate-x-1/2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 1.5L12 5 2 8.5" />
        </svg>
      ) : stroke?.staccato ? (
        <span className="absolute left-1/2 top-[11%] h-2 w-2 -translate-x-1/2 rounded-[1px] bg-current" />
      ) : null}
    </div>
  );
}
