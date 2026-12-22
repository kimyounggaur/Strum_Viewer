import { engine } from '../../audio/engineInstance';
import type { StrumPattern, StrumRhythm } from '../../data/strumTypes';
import { useTransportSnapshot } from '../../hooks/useTransportClock';
import { cx } from '../../lib/cx';
import { beatOf, type StrokeCell } from '../../lib/strokeGrid';
import { useNowCell } from './useNowCell';

type BeatLampsProps = {
  pattern: StrumPattern;
  rhythm: StrumRhythm;
  cells: StrokeCell[];
  className?: string;
};

/** 지금 몇 번째 박인지. 준비 박자 때도 켜진다. */
export function BeatLamps({ pattern, rhythm, cells, className }: BeatLampsProps) {
  const now = useNowCell(pattern, cells);
  const { countIn } = useTransportSnapshot();
  const active =
    now >= 0
      ? beatOf(cells[now].step, rhythm)
      : countIn && engine.patternId === pattern.id
        ? countIn.beat - 1
        : -1;

  return (
    <div className={cx('flex min-w-0 gap-1.5', className)} aria-hidden="true">
      {Array.from({ length: rhythm.beatsPerBar }, (_, beat) => (
        <span
          key={beat}
          className={cx(
            'grid aspect-square w-[clamp(22px,7.6vw,30px)] place-items-center rounded-full text-sm font-extrabold transition-colors duration-75',
            beat === active ? 'bg-now text-white' : 'bg-slate-100 text-slate-600',
          )}
        >
          {beat + 1}
        </span>
      ))}
    </div>
  );
}
