import type { StrumPattern } from '../../data/strumTypes';
import { cx } from '../../lib/cx';
import type { StrokeCell, StrokeRow } from '../../lib/strokeGrid';
import { StrokeTile } from './strokeSymbols';
import { useNowCell } from './useNowCell';

type StrokeGridProps = { pattern: StrumPattern; rows: StrokeRow[]; cells: StrokeCell[] };

/**
 * 세로로 든 폰의 화살표. 한 마디 전체가 스크롤 없이 두세 줄에 보이고,
 * 남는 화면 높이만큼 칸이 커진다. 읽어 주는 순서는 StrokeOrder가 따로 맡는다.
 */
export function StrokeGrid({ pattern, rows, cells }: StrokeGridProps) {
  const now = useNowCell(pattern, cells);
  const nowStep = cells[now]?.step ?? -1;

  return (
    <div className="flex flex-1 flex-col gap-3 short:gap-1.5" aria-hidden="true">
      {rows.map((row) => (
        <div key={row.key} className="flex min-h-[60px] flex-1 gap-2.5">
          {row.beats.map((beat) => (
            <div key={beat.key} className="flex min-w-0 flex-1 gap-1">
              {beat.slots.map((slot) => {
                const active = slot.cells.some((cell) => cell.step === nowStep);
                return (
                  <div key={slot.cells[0].step} className="flex min-w-0 flex-1 flex-col gap-1">
                    <div
                      className={cx(
                        'h-6 text-center font-extrabold leading-6',
                        slot.isBeat ? 'text-lg' : 'text-[15px]',
                        active ? 'text-now' : slot.isBeat ? 'text-ink' : 'text-slate-600',
                      )}
                    >
                      {/* 16분음표 자리(e, a)는 비워 박과 &만 눈에 들어오게 한다 */}
                      {slot.label === 'e' || (slot.label === 'a' && beat.slots.length === 4)
                        ? ''
                        : slot.label}
                    </div>
                    <div className="flex flex-1 gap-[3px]">
                      {slot.cells.map((cell) => (
                        <StrokeTile
                          key={cell.step}
                          stroke={cell.stroke}
                          now={cell.step === nowStep}
                          className="flex-1 rounded-xl"
                          arrowClassName="h-[58%] max-h-[104px] w-auto max-w-[66%]"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
