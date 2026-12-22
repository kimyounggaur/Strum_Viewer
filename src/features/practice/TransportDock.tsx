import {
  Minimize2,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { StrumPattern } from '../../data/strumTypes';
import type { Transport } from '../../hooks/useTransport';
import { cx } from '../../lib/cx';
import type { StrokeCell } from '../../lib/strokeGrid';
import { BeatLamps } from './BeatLamps';
import { TempoControl } from './TempoControl';

export type TransportDockProps = {
  pattern: StrumPattern;
  transport: Transport;
  cells: StrokeCell[];
  onPrevious?: () => void;
  onNext?: () => void;
  onOpenOptions?: () => void;
  onOpenTempo?: () => void;
};

type DockButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon: ReactNode; label: string };

/** 아이콘 아래 이름이 붙은 버튼 */
function DockButton({ icon, label, className, ...props }: DockButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        'flex h-14 w-14 flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-bold leading-none text-slate-700 transition-colors',
        'enabled:hover:bg-slate-100 disabled:opacity-35',
        className,
      )}
      {...props}
    >
      {icon}
      {label}
    </button>
  );
}

const icon = 'h-6 w-6';

function LoopButton({ transport }: { transport: Transport }) {
  const { loop } = transport.options;
  return (
    <DockButton
      icon={<Repeat className={icon} aria-hidden="true" />}
      label="반복"
      aria-pressed={loop}
      onClick={() => transport.setOptions({ loop: !loop })}
      className={loop ? '!bg-brand-soft !text-brand-deep' : undefined}
    />
  );
}

function PlayButton({ transport, className }: { transport: Transport; className?: string }) {
  const running = transport.status !== 'idle';
  return (
    <button
      type="button"
      aria-label={running ? '멈춤' : '재생'}
      onClick={() => void transport.toggle()}
      className={cx(
        'grid shrink-0 place-items-center rounded-full text-white transition-colors',
        running
          ? 'bg-ink hover:bg-slate-700'
          : 'bg-brand shadow-[0_6px_16px_rgba(15,118,110,0.28)] hover:bg-brand-deep',
        className,
      )}
    >
      {running ? (
        <Square className="h-7 w-7 fill-current" aria-hidden="true" />
      ) : (
        <Play className="ml-1 h-8 w-8 fill-current" aria-hidden="true" />
      )}
    </button>
  );
}

/** 세로로 든 폰: 엄지가 닿는 아래쪽에 두 줄로 고정 */
export function TransportDock(props: TransportDockProps) {
  const { pattern, transport, cells, onPrevious, onNext, onOpenOptions, onOpenTempo } = props;
  return (
    <section
      aria-label="재생"
      className="sticky bottom-0 z-20 shrink-0 rounded-t-3xl bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-1px_0_#e2e8f0,0_-10px_28px_rgba(15,23,42,0.07)]"
    >
      <div className="mx-auto max-w-[480px]">
        <div className="flex items-center justify-between gap-2">
          {pattern.rhythm ? (
            <BeatLamps pattern={pattern} rhythm={pattern.rhythm} cells={cells} />
          ) : (
            <span />
          )}
          <TempoControl pattern={pattern} transport={transport} onOpenDetail={onOpenTempo} />
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <DockButton
            icon={<SlidersHorizontal className={icon} aria-hidden="true" />}
            label="옵션"
            onClick={onOpenOptions}
          />
          <DockButton
            icon={<SkipBack className={icon} aria-hidden="true" />}
            label="이전"
            onClick={onPrevious}
            disabled={!onPrevious}
          />
          <PlayButton transport={transport} className="h-[72px] w-[72px] short:h-14 short:w-14" />
          <DockButton
            icon={<SkipForward className={icon} aria-hidden="true" />}
            label="다음"
            onClick={onNext}
            disabled={!onNext}
          />
          <LoopButton transport={transport} />
        </div>
      </div>
    </section>
  );
}

type WideDockProps = TransportDockProps & {
  /** 높이가 낮은 화면(가로로 든 폰) */
  compact: boolean;
  /** 90도 돌려 그린 화면. 아래쪽이 폰의 옆면이라 홈 막대 자리를 비울 필요가 없다 */
  turned: boolean;
  /** 크게 보기에서 나가기 */
  onExitWide?: () => void;
};

/** 가로 화면: 악보를 가리지 않게 한 줄로 */
export function WideDock(props: WideDockProps) {
  const { pattern, transport, cells, compact, turned, onExitWide } = props;
  const { onPrevious, onNext, onOpenOptions, onOpenTempo } = props;
  const running = transport.status !== 'idle';

  if (compact) {
    const flat =
      'flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[15px] font-bold transition-colors disabled:opacity-35';
    const { loop } = transport.options;
    return (
      <section
        aria-label="재생"
        className={cx(
          'shrink-0 border-t border-slate-200 bg-canvas',
          !turned && 'pb-[env(safe-area-inset-bottom)]',
        )}
      >
        <div className="edge-x flex h-14 items-center justify-between gap-1 [--edge:0.5rem]">
          <div className="flex items-center">
            {onExitWide ? (
              <button
                type="button"
                onClick={onExitWide}
                className={cx(flat, 'text-slate-700 hover:bg-slate-200')}
              >
                <Minimize2 className="h-5 w-5" aria-hidden="true" />
                작게 보기
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenOptions}
                className={cx(flat, 'text-slate-700 hover:bg-slate-200')}
              >
                <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                옵션
              </button>
            )}
            <button
              type="button"
              aria-label="이전 패턴"
              onClick={onPrevious}
              disabled={!onPrevious}
              className={cx(flat, 'text-slate-700 enabled:hover:bg-slate-200')}
            >
              <SkipBack className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="다음 패턴"
              onClick={onNext}
              disabled={!onNext}
              className={cx(flat, 'text-slate-700 enabled:hover:bg-slate-200')}
            >
              <SkipForward className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <TempoControl
            pattern={pattern}
            transport={transport}
            onOpenDetail={onOpenTempo}
            compact
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={loop}
              onClick={() => transport.setOptions({ loop: !loop })}
              className={cx(flat, loop ? 'bg-brand-soft text-brand-deep' : 'text-slate-600')}
            >
              <Repeat className="h-5 w-5" aria-hidden="true" />
              반복
            </button>
            <button
              type="button"
              onClick={() => void transport.toggle()}
              className={cx(flat, 'px-5 text-base text-white', running ? 'bg-ink' : 'bg-brand')}
            >
              {running ? (
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              )}
              {running ? '멈춤' : '재생'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="재생"
      className="edge-x shrink-0 border-t border-slate-200 bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 [--edge:1.5rem]"
    >
      <div className="mx-auto grid max-w-[1000px] grid-cols-[1fr_auto_1fr] items-center gap-6">
        <TempoControl pattern={pattern} transport={transport} onOpenDetail={onOpenTempo} />
        <div className="flex items-center gap-3">
          <DockButton
            icon={<SkipBack className={icon} aria-hidden="true" />}
            label="이전"
            onClick={onPrevious}
            disabled={!onPrevious}
          />
          <PlayButton transport={transport} className="h-[72px] w-[72px]" />
          <DockButton
            icon={<SkipForward className={icon} aria-hidden="true" />}
            label="다음"
            onClick={onNext}
            disabled={!onNext}
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          {pattern.rhythm ? (
            <BeatLamps pattern={pattern} rhythm={pattern.rhythm} cells={cells} />
          ) : null}
          <LoopButton transport={transport} />
          {onOpenOptions ? (
            <DockButton
              icon={<SlidersHorizontal className={icon} aria-hidden="true" />}
              label="옵션"
              onClick={onOpenOptions}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
