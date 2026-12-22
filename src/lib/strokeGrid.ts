import type { Stroke, StrumRhythm } from '../data/strumTypes';
import { barCount, cellsInBar, formatBeatLabels, loopDuration, stepToTime } from './rhythm';

/** 화살표 한 칸. 치지 않는 칸은 stroke가 없다. */
export type StrokeCell = {
  /** 루프 전체 기준 step */
  step: number;
  /** 이 칸이 시작하는 시각. 루프 길이를 1로 본 값이라 빠르기와 무관하다(스윙 반영) */
  at: number;
  strokeIndex: number;
  stroke: Stroke | null;
};

/** 이름표 하나가 붙는 자리. 16분음표로 쪼개진 셋잇단 음은 칸이 둘 들어간다. */
export type StrokeSlot = { label: string; isBeat: boolean; cells: StrokeCell[] };
export type StrokeBeat = { key: number; slots: StrokeSlot[] };
export type StrokeRow = { key: number; beats: StrokeBeat[] };

/** 폰 한 줄에 두는 최대 자리 수. 넘으면 화살표가 팔 길이에서 안 보일 만큼 작아진다. */
const MAX_SLOTS_PER_ROW = 8;

/** 셋잇단·겹박자를 16분음표까지 쪼갠 데이터(박당 6칸)는 두 칸이 한 자리다. */
function cellsPerSlot(rhythm: StrumRhythm): number {
  return rhythm.subdivision === 6 ? 2 : 1;
}

/**
 * 한 줄에 몇 박을 둘지. 박 경계에서만 나누고, 마디 안에서 줄마다 박 수가 같게 한다.
 * 한 줄로 끝나면 화살표가 필요 이상 작아지므로 최소 두 줄을 쓴다.
 *   4/4 → 2박씩 두 줄, 3/4 두 마디 → 마디마다 한 줄, 3/4 셋잇단 → 1박씩 세 줄, 6/8 → 1박씩 두 줄
 */
export function beatsPerRow(rhythm: StrumRhythm): number {
  const slotsPerBeat = rhythm.subdivision / cellsPerSlot(rhythm);
  for (let beats = rhythm.beatsPerBar; beats > 1; beats -= 1) {
    if (rhythm.beatsPerBar % beats !== 0) continue;
    const rows = (rhythm.beatsPerBar / beats) * barCount(rhythm);
    if (beats * slotsPerBeat <= MAX_SLOTS_PER_ROW && rows >= 2) return beats;
  }
  return 1;
}

/** 리듬을 "줄 → 박 → 자리 → 칸"으로 나눈다. */
export function buildStrokeRows(rhythm: StrumRhythm): StrokeRow[] {
  const labels = formatBeatLabels(rhythm);
  const total = loopDuration(rhythm, 60);
  const strokeAt = new Map(rhythm.strokes.map((stroke, index) => [stroke.step, index]));
  const perSlot = cellsPerSlot(rhythm);

  const toCell = (step: number): StrokeCell => {
    const strokeIndex = strokeAt.get(step) ?? -1;
    return {
      step,
      at: stepToTime(step, rhythm, 60) / total,
      strokeIndex,
      stroke: strokeIndex >= 0 ? rhythm.strokes[strokeIndex] : null,
    };
  };

  const toSlot = (step: number): StrokeSlot => {
    const cells = [toCell(step)];
    // 뒤쪽 16분음표는 실제로 칠 때만 칸을 만든다
    if (perSlot === 2 && strokeAt.has(step + 1)) cells.push(toCell(step + 1));
    return { label: labels[step], isBeat: step % rhythm.subdivision === 0, cells };
  };

  const perRow = beatsPerRow(rhythm);
  const beats: StrokeBeat[] = Array.from(
    { length: rhythm.beatsPerBar * barCount(rhythm) },
    (_, beat) => ({
      key: beat,
      slots: Array.from({ length: rhythm.subdivision / perSlot }, (__, slot) =>
        toSlot(beat * rhythm.subdivision + slot * perSlot),
      ),
    }),
  );

  const rows: StrokeRow[] = [];
  for (let start = 0; start < beats.length; start += perRow) {
    rows.push({ key: start, beats: beats.slice(start, start + perRow) });
  }
  return rows;
}

export function cellsOf(rows: StrokeRow[]): StrokeCell[] {
  return rows.flatMap((row) => row.beats.flatMap((beat) => beat.slots.flatMap((s) => s.cells)));
}

/** 진행도(0..1)에서 지금 칸의 순번. 재생 전이면 -1을 넘겨 -1을 받는다. */
export function cellIndexAt(cells: StrokeCell[], progress: number): number {
  let current = -1;
  for (let index = 0; index < cells.length; index += 1) {
    if (cells[index].at > progress + 1e-6) break;
    current = index;
  }
  return current;
}

/** 마디 안에서 몇 번째 박인지(0부터) */
export function beatOf(step: number, rhythm: StrumRhythm): number {
  return Math.floor((step % cellsInBar(rhythm)) / rhythm.subdivision);
}
