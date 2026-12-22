import { describe, expect, it } from 'vitest';
import { getPatternById, strumPatterns } from '../data/patterns';
import { loopDuration, stepToTime } from './rhythm';
import { buildStrokeRows, cellsOf } from './strokeGrid';
import { scoreTrackOf, xAtProgress, xAtStep } from './scoreTrack';

describe.each(strumPatterns.map((pattern) => [pattern.id, pattern] as const))(
  '%s',
  (_id, pattern) => {
    const rhythm = pattern.rhythm!;
    const track = scoreTrackOf(pattern)!;

    it('악보에서 잰 기호 위치가 스트로크마다 있다', () => {
      expect(pattern.score).toBeDefined();
      expect(pattern.score!.strokeX).toHaveLength(rhythm.strokes.length);
      for (const x of pattern.score!.strokeX) {
        expect(x).toBeGreaterThan(0.02);
        expect(x).toBeLessThan(0.99);
      }
    });

    it('소리 나는 순간 재생선은 그 기호 위에 있다', () => {
      rhythm.strokes.forEach((stroke, index) => {
        const progress = stepToTime(stroke.step, rhythm, 60) / loopDuration(rhythm, 60);
        expect(xAtProgress(track, progress)).toBeCloseTo(pattern.score!.strokeX[index], 6);
        expect(xAtStep(track, stroke.step, rhythm)).toBeCloseTo(pattern.score!.strokeX[index], 6);
      });
    });

    it('재생선은 되돌아가지 않고, 칸 위치도 왼쪽에서 오른쪽으로 놓인다', () => {
      let previous = -1;
      for (let i = 0; i <= 200; i += 1) {
        const x = xAtProgress(track, i / 200);
        expect(x).toBeGreaterThanOrEqual(previous);
        previous = x;
      }
      const cellX = cellsOf(buildStrokeRows(rhythm)).map((cell) =>
        xAtStep(track, cell.step, rhythm),
      );
      cellX.forEach((x, index) => {
        if (index > 0) expect(x).toBeGreaterThan(cellX[index - 1]);
      });
    });
  },
);

describe('scoreTrackOf', () => {
  it('셔플의 뒤 음은 인쇄 위치(박의 3/4)에 놓인다', () => {
    const pattern = getPatternById('shuffle_ex01')!;
    const [first, second, third] = pattern.score!.strokeX;
    expect((second - first) / (third - first)).toBeCloseTo(0.75, 1);
  });

  it('연습용 악보가 없으면 원본 이미지와 어림 위치로 대신한다', () => {
    const pattern = { ...getPatternById('six-eight_ex01')!, score: undefined };
    const track = scoreTrackOf(pattern)!;
    expect(track.image.src).toBe(pattern.imageSrc);
    expect(xAtProgress(track, 0)).toBeCloseTo(pattern.rhythm!.imageLeftPad!, 6);
    expect(xAtProgress(track, 1)).toBeCloseTo(pattern.rhythm!.imageRightPad!, 6);
  });

  it('리듬 데이터가 없으면 null', () => {
    expect(scoreTrackOf({ ...strumPatterns[0], rhythm: undefined })).toBeNull();
  });
});
