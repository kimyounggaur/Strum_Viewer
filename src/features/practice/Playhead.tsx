import { useRef } from 'react';
import { engine } from '../../audio/engineInstance';
import type { StrumPattern } from '../../data/strumTypes';
import { usePlayheadFrame } from '../../hooks/useTransportClock';
import { xAtProgress, type ScoreTrack } from '../../lib/scoreTrack';

type PlayheadProps = {
  pattern: StrumPattern;
  track: ScoreTrack;
  /** 목록용 악보처럼 한 줄 전체를 보일 때, 리듬 구간이 놓인 [왼쪽, 오른쪽] */
  region?: [number, number];
  className?: string;
};

const reducedMotion = '(prefers-reduced-motion: reduce)';

/**
 * 악보 위를 지나가는 주황색 띠. 소리가 나는 순간 정확히 그 기호 위에 온다.
 * 매 프레임 DOM을 직접 옮긴다(React 렌더 없음). 부모는 악보 이미지와 폭이 같아야 한다.
 */
export function Playhead({ pattern, track, region = [0, 1], className }: PlayheadProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  usePlayheadFrame((position) => {
    const element = ref.current;
    if (!element) return;
    const visible = engine.patternId === pattern.id && position.status !== 'idle';
    element.style.opacity = visible ? '1' : '0';
    if (!visible) return;

    let progress = position.progress;
    if (window.matchMedia(reducedMotion).matches) {
      // 미끄러지지 않고 기호에서 기호로 건너뛴다
      const passed = track.points.filter((point) => point.at <= progress + 1e-6);
      progress = passed.at(-1)?.at ?? 0;
    }
    const x = region[0] + (region[1] - region[0]) * xAtProgress(track, progress);
    element.style.transform = `translateX(${x * 100}%)`;
  });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-0 mix-blend-multiply"
    >
      <div
        className={`absolute inset-y-0 left-0 w-6 -translate-x-1/2 rounded-md bg-orange-500/30 ${className ?? ''}`}
      />
    </div>
  );
}
