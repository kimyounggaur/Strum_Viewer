import type { StrumRhythm } from '../../data/strumTypes';
import { cx } from '../../lib/cx';
import { PrintedSymbol, StrokeArrow } from './strokeSymbols';

/** 이 패턴에 실제로 나오는 기호만 설명한다: 악보 기호 = 화살표 = 뜻 */
export function SymbolGuide({ rhythm, className }: { rhythm: StrumRhythm; className?: string }) {
  const has = (test: (stroke: StrumRhythm['strokes'][number]) => boolean) =>
    rhythm.strokes.some(test);
  const item = 'flex h-8 items-center gap-1.5 rounded-full bg-slate-100 px-3';

  return (
    <ul
      aria-label="기호 읽는 법"
      className={cx(
        'flex flex-wrap items-center justify-center gap-1.5 text-sm font-bold text-slate-700',
        className,
      )}
    >
      {has((stroke) => stroke.dir === 'down') ? (
        <li className={item}>
          <PrintedSymbol kind="down" />
          <StrokeArrow dir="down" className="h-4 w-auto text-brand" />
          내려치기
        </li>
      ) : null}
      {has((stroke) => stroke.dir === 'up') ? (
        <li className={item}>
          <PrintedSymbol kind="up" />
          <StrokeArrow dir="up" className="h-4 w-auto text-brand" />
          올려치기
        </li>
      ) : null}
      {has((stroke) => Boolean(stroke.accent)) ? (
        <li className={item}>
          <PrintedSymbol kind="accent" />
          세게
        </li>
      ) : null}
      {has((stroke) => Boolean(stroke.staccato)) ? (
        <li className={item}>
          <span className="h-1.5 w-1.5 bg-current" aria-hidden="true" />
          짧게 끊기
        </li>
      ) : null}
      {has((stroke) => Boolean(stroke.tie)) ? (
        <li className={item}>
          <span
            className="h-4 w-3.5 rounded border-2 border-dashed border-slate-500"
            aria-hidden="true"
          />
          치지 않기
        </li>
      ) : null}
    </ul>
  );
}
