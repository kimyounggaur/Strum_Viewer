import { describe, expect, it } from 'vitest';
import { getPatternById, strumPatterns } from '../data/patterns';
import { beatOf, beatsPerRow, buildStrokeRows, cellIndexAt, cellsOf } from './strokeGrid';

const rhythmOf = (id: string) => getPatternById(id)!.rhythm!;
const layout = (id: string) =>
  buildStrokeRows(rhythmOf(id)).map((row) => row.beats.flatMap((beat) => beat.slots).length);

describe('buildStrokeRows — 줄 나눔', () => {
  it.each([
    ['sixteen-beat-variation_ex04', [8, 8]], // 4/4 16비트: 2박씩
    ['slow-rock_ex03', [6, 6]], // 4/4 셋잇단: 2박씩
    ['twelve-eight_ex08', [6, 6]],
    ['shuffle_ex01', [4, 4]],
    ['three-four_ex02', [6, 6]], // 두 마디: 마디마다 한 줄
    ['three-four_ex11', [3, 3, 3]], // 셋잇단 한 마디: 1박씩
    ['six-eight_ex02', [3, 3]],
  ])('%s → %j', (id, expected) => {
    expect(layout(id)).toEqual(expected);
  });

  it('셋잇단 음을 16분음표로 쪼갠 자리에만 칸이 둘 생긴다', () => {
    const [first] = buildStrokeRows(rhythmOf('slow-rock_ex03'));
    const cells = first.beats[0].slots.map((slot) => slot.cells.map((cell) => cell.stroke?.dir));
    expect(cells).toEqual([['down', 'up'], ['down'], ['down']]); // ⊓V ⊓ ⊓
  });
});

describe.each(strumPatterns.map((pattern) => [pattern.id, pattern.rhythm!] as const))(
  '%s',
  (_id, rhythm) => {
    const rows = buildStrokeRows(rhythm);
    const cells = cellsOf(rows);

    it('두세 줄, 한 줄 8자리 이하', () => {
      expect(rows.length).toBeGreaterThanOrEqual(2);
      expect(rows.length).toBeLessThanOrEqual(3);
      for (const row of rows) {
        expect(row.beats).toHaveLength(beatsPerRow(rhythm));
        expect(row.beats.flatMap((beat) => beat.slots).length).toBeLessThanOrEqual(8);
      }
    });

    it('모든 스트로크가 순서대로 한 번씩 나온다', () => {
      const shown = cells.filter((cell) => cell.stroke).map((cell) => cell.strokeIndex);
      expect(shown).toEqual(rhythm.strokes.map((_, index) => index));
    });

    it('칸 시각은 0에서 시작해 늘어나고, 칸 시작 순간 그 칸이 "지금"이다', () => {
      expect(cells[0].at).toBe(0);
      cells.forEach((cell, index) => {
        if (index > 0) expect(cell.at).toBeGreaterThan(cells[index - 1].at);
        expect(cell.at).toBeLessThan(1);
        expect(cellIndexAt(cells, cell.at)).toBe(index);
      });
    });
  },
);

describe('beatOf', () => {
  it('두 마디 패턴은 마디마다 1박부터 다시 센다', () => {
    const rhythm = rhythmOf('three-four_ex02');
    expect([0, 2, 4, 6, 8, 10].map((step) => beatOf(step, rhythm))).toEqual([0, 1, 2, 0, 1, 2]);
  });
});
