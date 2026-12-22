import type { StrumPattern } from '../../data/strumTypes';
import { formatBeatLabels } from '../../lib/rhythm';
import { xAtStep, type ScoreTrack } from '../../lib/scoreTrack';
import type { StrokeCell } from '../../lib/strokeGrid';
import { StrokeTile } from './strokeSymbols';
import { useNowCell } from './useNowCell';

type StrokeLaneProps = { pattern: StrumPattern; track: ScoreTrack; cells: StrokeCell[] };

/**
 * 가로 화면의 화살표 줄. 칸마다 악보에서 잰 기호 바로 아래에 놓여,
 * ⊓·V와 ↓·↑가 위아래로 짝을 이룬다.
 */
export function StrokeLane({ pattern, track, cells }: StrokeLaneProps) {
  const now = useNowCell(pattern, cells);
  const rhythm = pattern.rhythm!;
  const labels = formatBeatLabels(rhythm);
  const centers = cells.map((cell) => xAtStep(track, cell.step, rhythm));

  return (
    <div className="relative h-[calc(var(--lane)+30px)]" aria-hidden="true">
      {cells.map((cell, index) => {
        const before = index > 0 ? centers[index] - centers[index - 1] : 1;
        const after = index < cells.length - 1 ? centers[index + 1] - centers[index] : 1;
        const width = Math.min(before, after, 0.075) * 0.88;
        const label = labels[cell.step];
        const isBeat = cell.step % rhythm.subdivision === 0;
        return (
          <div
            key={cell.step}
            className="absolute inset-y-0 flex -translate-x-1/2 flex-col items-stretch gap-1 pt-1"
            style={{ left: `${centers[index] * 100}%`, width: `${width * 100}%` }}
          >
            <StrokeTile
              stroke={cell.stroke}
              now={index === now}
              className="h-[var(--lane)] rounded-lg"
              arrowClassName="h-[62%] w-auto max-w-[70%]"
            />
            <div
              className={
                isBeat
                  ? `text-center text-base font-extrabold leading-5 ${index === now ? 'text-now' : ''}`
                  : 'text-center text-[13px] font-bold leading-5 text-slate-600'
              }
            >
              {label === 'e' || (label === 'a' && rhythm.subdivision === 4) ? '' : label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
