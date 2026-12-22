import type { ScoreImage, StrumPattern, StrumRhythm } from '../data/strumTypes';
import { cellsInLoop, loopDuration, stepToTime } from './rhythm';

/**
 * 악보 이미지 위의 가로 위치.
 * 인쇄된 음표 간격은 고르지 않고(제본된 교재), 셔플은 인쇄 위치와 소리 나는 시각이 다르다.
 * 그래서 기호마다 "소리 나는 시각 ↔ 잰 위치"를 점으로 두고 그 사이를 잇는다.
 * → 재생선은 소리가 나는 순간 정확히 그 기호 위에 있다.
 */
type Point = {
  /** 루프 진행도 0..1 */
  at: number;
  /** 인쇄 위치 기준 칸 번호 */
  cell: number;
  /** 이미지 폭 기준 0..1 */
  x: number;
};

export type ScoreTrack = { image: ScoreImage; points: Point[] };

/** 셔플은 점8분+16분으로 인쇄되므로 뒤 음이 박의 3/4 지점에 있다. */
function printedCell(step: number, rhythm: StrumRhythm): number {
  return rhythm.feelTiming === 'swing' && step % 2 === 1 ? step + 0.5 : step;
}

export function scoreTrackOf(pattern: StrumPattern): ScoreTrack | null {
  const { rhythm, score } = pattern;
  if (!rhythm) return null;

  const image: ScoreImage = score ?? {
    src: pattern.imageSrc,
    width: pattern.width,
    height: pattern.height,
  };
  const startX = score?.startX ?? rhythm.imageLeftPad ?? 0.12;
  const endX = score?.endX ?? rhythm.imageRightPad ?? 0.92;
  const cells = cellsInLoop(rhythm);
  const total = loopDuration(rhythm, 60);
  const measured = score?.strokeX.length === rhythm.strokes.length ? score.strokeX : null;

  const points: Point[] = rhythm.strokes.map((stroke, index) => {
    const cell = printedCell(stroke.step, rhythm);
    return {
      at: stepToTime(stroke.step, rhythm, 60) / total,
      cell,
      x: measured ? measured[index] : startX + ((endX - startX) * cell) / cells,
    };
  });
  if (points[0]?.cell !== 0) points.unshift({ at: 0, cell: 0, x: startX });
  points.push({ at: 1, cell: cells, x: endX });
  return { image, points };
}

function interpolate(points: Point[], key: 'at' | 'cell', value: number): number {
  let index = 1;
  while (index < points.length - 1 && points[index][key] < value) index += 1;
  const from = points[index - 1];
  const to = points[index];
  const ratio = (value - from[key]) / (to[key] - from[key]);
  return from.x + (to.x - from.x) * Math.min(1, Math.max(0, ratio));
}

/** 재생 진행도 → 재생선 위치 */
export function xAtProgress(track: ScoreTrack, progress: number): number {
  return interpolate(track.points, 'at', progress);
}

/** step → 그 칸이 악보에서 놓이는 위치 (쉬는 칸은 이웃 기호 사이) */
export function xAtStep(track: ScoreTrack, step: number, rhythm: StrumRhythm): number {
  return interpolate(track.points, 'cell', printedCell(step, rhythm));
}
