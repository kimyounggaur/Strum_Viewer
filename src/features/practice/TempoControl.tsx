import { Minus, Plus } from 'lucide-react';
import type { StrumPattern } from '../../data/strumTypes';
import { useHoldRepeat } from '../../hooks/useHoldRepeat';
import { BPM_MAX, BPM_MIN, type Transport } from '../../hooks/useTransport';
import { cx } from '../../lib/cx';

type TempoControlProps = {
  pattern: StrumPattern;
  transport: Transport;
  /** 숫자를 누르면 자세한 조절 시트를 연다. 없으면 숫자만 보인다 */
  onOpenDetail?: () => void;
  compact?: boolean;
};

const STEP = 2;
const round =
  'grid shrink-0 place-items-center rounded-full text-ink transition-colors enabled:hover:bg-slate-200 disabled:opacity-35';

/** 빠르기 −/+. 짧게 누르면 2씩, 누르고 있으면 계속 바뀐다. */
export function TempoControl({ pattern, transport, onOpenDetail, compact }: TempoControlProps) {
  const { bpm, setBpm } = transport;
  const slower = useHoldRepeat(() => setBpm(bpm - STEP));
  const faster = useHoldRepeat(() => setBpm(bpm + STEP));
  const recommended = pattern.recommendedBpm.default;
  // compact는 회색 바탕의 낮은 조작부에 놓인다
  const size = compact ? 'h-11 w-11 bg-white' : 'h-12 w-12 bg-slate-100';

  const number = (
    <>
      <span className="whitespace-nowrap leading-none">
        <span className="text-[26px] font-extrabold tabular-nums">{bpm}</span>
        <span className="text-[13px] font-bold text-slate-600"> BPM</span>
      </span>
      {compact ? null : (
        <span className="mt-1 whitespace-nowrap text-[13px] font-semibold leading-none text-slate-600">
          {bpm === recommended ? '추천 빠르기' : `추천 ${recommended}`}
        </span>
      )}
    </>
  );
  const box = 'flex w-[92px] flex-col items-center justify-center rounded-xl';

  return (
    <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label="빠르기">
      <button
        type="button"
        aria-label="느리게"
        disabled={bpm <= BPM_MIN}
        className={cx(round, size)}
        {...slower}
      >
        <Minus className="h-[22px] w-[22px]" strokeWidth={2.6} aria-hidden="true" />
      </button>
      {onOpenDetail ? (
        <button type="button" onClick={onOpenDetail} className={cx(box, 'h-12 hover:bg-slate-100')}>
          {number}
          <span className="sr-only">, 자세히 조절</span>
        </button>
      ) : (
        <div className={cx(box, 'h-11')}>{number}</div>
      )}
      <button
        type="button"
        aria-label="빠르게"
        disabled={bpm >= BPM_MAX}
        className={cx(round, size)}
        {...faster}
      >
        <Plus className="h-[22px] w-[22px]" strokeWidth={2.6} aria-hidden="true" />
      </button>
    </div>
  );
}
