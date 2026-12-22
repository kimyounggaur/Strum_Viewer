import { ChevronLeft, Heart, Info, Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLastNavigationType } from '../../app/useHashRoute';
import { IconButton } from '../../components/ui/IconButton';
import { exLabel, exTitle } from '../../data/labels';
import { getNeighborPatterns, getPatternsByCategory } from '../../data/patterns';
import { categoryById } from '../../data/strumCategories';
import type { StrumPattern } from '../../data/strumTypes';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTransport } from '../../hooks/useTransport';
import { useWakeLock } from '../../hooks/useWakeLock';
import { cx } from '../../lib/cx';
import { scoreTrackOf } from '../../lib/scoreTrack';
import { buildStrokeRows, cellsOf } from '../../lib/strokeGrid';
import { clearAutoPlay, isAutoPlayRequested } from './autoPlay';
import { BeatLamps } from './BeatLamps';
import { CountIn } from './CountIn';
import { Playhead } from './Playhead';
import { OptionsSheet, TempoSheet } from './PracticeSheets';
import { ScoreSheet } from './ScoreSheet';
import { StrokeGrid } from './StrokeGrid';
import { StrokeLane } from './StrokeLane';
import { StrokeOrder } from './StrokeOrder';
import { SymbolGuide } from './SymbolGuide';
import { TransportDock, WideDock } from './TransportDock';
import { enterFullscreen, exitFullscreen } from './wideScreen';

type PracticeScreenProps = {
  pattern: StrumPattern;
  /** 크게 보기 */
  wide: boolean;
  isFavorite: boolean;
  onToggleFavorite: (patternId: string) => void;
  onBack: () => void;
  onOpenPattern: (patternId: string) => void;
  onEnterWide: () => void;
  onExitWide: () => void;
};

/**
 * 연습 화면. 악보 → 화살표 → 재생만 남기고 나머지 설정은 시트에 둔다.
 *   세로: 악보 아래에 화살표 두세 줄 (폰을 앞에 세워 두고 혼자 연습하는 기본 화면)
 *   가로: 악보의 기호 바로 아래에 화살표가 한 줄로 정렬
 */
export function PracticeScreen({
  pattern,
  wide,
  isFavorite,
  onToggleFavorite,
  onBack,
  onOpenPattern,
  onEnterWide,
  onExitWide,
}: PracticeScreenProps) {
  const { rhythm } = pattern;
  const transport = useTransport(pattern);
  const { toggle, play, status } = transport;
  const [sheet, setSheet] = useState<'options' | 'tempo' | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const landscape = useMediaQuery('(orientation: landscape) and (min-width: 560px)');
  const short = useMediaQuery('(max-height: 500px)');
  const phonePortrait = useMediaQuery('(orientation: portrait) and (max-width: 639px)');
  const turned = wide && phonePortrait;
  const aligned = wide || landscape;
  const compact = turned || (aligned && short);

  const rows = useMemo(() => (rhythm ? buildStrokeRows(rhythm) : []), [rhythm]);
  const cells = useMemo(() => cellsOf(rows), [rows]);
  const track = useMemo(() => scoreTrackOf(pattern), [pattern]);
  const image = track?.image ?? {
    src: pattern.imageSrc,
    width: pattern.width,
    height: pattern.height,
  };

  useWakeLock(status !== 'idle');

  const { previous, next } = getNeighborPatterns(pattern);
  const goPrevious = previous ? () => onOpenPattern(previous.id) : undefined;
  const goNext = next ? () => onOpenPattern(next.id) : undefined;

  // 목록에서 들어왔으면 제목으로 포커스를 옮겨 스크린리더가 새 화면을 읽게 한다.
  useEffect(() => {
    if (getLastNavigationType() === 'push') titleRef.current?.focus({ preventScroll: true });
  }, []);

  // 홈의 "이어서 연습 ▶"로 들어왔으면 바로 재생한다.
  useEffect(() => {
    if (isAutoPlayRequested(pattern.id)) void play();
    // 화면을 연 순간 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pattern.id]);
  useEffect(() => {
    if (status !== 'idle') clearAutoPlay();
  }, [status]);

  const openWide = useCallback(() => {
    void enterFullscreen();
    onEnterWide();
  }, [onEnterWide]);

  // 크게 보기를 나가면 전체화면도 끝내고, 거꾸로 시스템 동작(Esc·뒤로)으로
  // 전체화면이 끝나면 크게 보기도 닫는다.
  useEffect(() => {
    if (!wide) return;
    let wasFullscreen = Boolean(document.fullscreenElement);
    const handleChange = () => {
      if (wasFullscreen && !document.fullscreenElement) onExitWide();
      wasFullscreen = Boolean(document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, [onExitWide, wide]);
  useEffect(() => {
    if (wide) return exitFullscreen;
  }, [wide]);

  const keyActions = useRef<Record<string, (() => void) | undefined>>({});
  useEffect(() => {
    keyActions.current = {
      ' ': () => void toggle(),
      ArrowLeft: goPrevious,
      ArrowRight: goNext,
      Escape: wide ? onExitWide : onBack,
      f: wide ? onExitWide : openWide,
    };
  });
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (document.querySelector('dialog[open]')) return; // 시트가 열려 있으면 시트의 몫
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;
      if (event.key === ' ' && target?.closest('button, a')) return; // 버튼은 Space로 눌린다
      const action =
        keyActions.current[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!action) return;
      event.preventDefault();
      action();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const category = categoryById[pattern.categoryId];
  const siblings = getPatternsByCategory(pattern.categoryId);
  const position = `${siblings.length}개 중 ${siblings.indexOf(pattern) + 1}번째`;

  const favorite = (
    <IconButton
      label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      aria-pressed={isFavorite}
      onClick={() => onToggleFavorite(pattern.id)}
      className={isFavorite ? 'text-rose-700' : ''}
    >
      <Heart className={cx('h-6 w-6', isFavorite && 'fill-current')} aria-hidden="true" />
    </IconButton>
  );

  const noArrows = (
    <p className="m-auto max-w-xs text-center text-base leading-7 text-slate-600">
      이 패턴은 아직 화살표가 없어요. 악보를 보면서 메트로놈에 맞춰 연습해 보세요.
    </p>
  );

  const note =
    pattern.notes ??
    (rhythm?.confidence === 'approx'
      ? '화살표가 악보와 조금 다를 수 있어요. 헷갈리면 악보를 따라 주세요.'
      : null);
  const notes = note ? (
    <p className="mx-auto mt-3 flex w-[calc(100%-1.5rem)] max-w-[736px] gap-2 rounded-2xl bg-sky-50 px-4 py-3 short:py-2 text-[15px] leading-6 text-sky-900">
      <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {note}
    </p>
  ) : null;

  const sheets = (
    <>
      <OptionsSheet
        open={sheet === 'options'}
        onClose={() => setSheet(null)}
        pattern={pattern}
        transport={transport}
      />
      <TempoSheet
        open={sheet === 'tempo'}
        onClose={() => setSheet(null)}
        pattern={pattern}
        transport={transport}
      />
    </>
  );

  const dock = {
    pattern,
    transport,
    cells,
    onPrevious: goPrevious,
    onNext: goNext,
    // 90도 돌려 그린 화면 위에는 시트가 세로로 떠서 읽을 수 없으므로 열지 않는다
    onOpenOptions: turned ? undefined : () => setSheet('options'),
    onOpenTempo: turned ? undefined : () => setSheet('tempo'),
  };

  if (aligned) {
    return (
      <div
        className={cx(
          'flex flex-col bg-white',
          turned && 'turned z-50',
          wide && !turned && 'fixed inset-0 z-50',
          !wide && 'fill-screen',
        )}
      >
        <header
          className={cx(
            'edge-x flex shrink-0 items-center',
            wide
              ? 'h-10 [--edge:1rem]'
              : compact
                ? 'h-12 [--edge:0.25rem]'
                : 'h-16 border-b border-slate-200 [--edge:0.5rem]',
          )}
        >
          {wide ? null : (
            <IconButton label="뒤로" onClick={onBack}>
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </IconButton>
          )}
          <h1
            ref={titleRef}
            tabIndex={-1}
            className={cx(
              'min-w-0 flex-1 truncate font-extrabold outline-none',
              wide || compact ? 'text-[17px]' : 'text-xl',
            )}
          >
            {exTitle(pattern)}{' '}
            <span className="text-[0.85em] font-semibold text-slate-600">
              · {pattern.timeSignature}
            </span>
          </h1>
          {compact && rhythm ? (
            <BeatLamps pattern={pattern} rhythm={rhythm} cells={cells} className="px-2" />
          ) : null}
          {wide && !compact ? (
            <IconButton label="작게 보기" onClick={onExitWide}>
              <Minimize2 className="h-6 w-6" aria-hidden="true" />
            </IconButton>
          ) : null}
          {wide ? null : (
            <>
              <IconButton label="크게 보기" onClick={openWide}>
                <Maximize2 className="h-6 w-6" aria-hidden="true" />
              </IconButton>
              {favorite}
            </>
          )}
        </header>
        <main className="flex min-h-0 flex-1 flex-col">
          {wide || compact ? null : notes}
          <div
            className={cx(
              'edge-x score-fit mx-auto grid min-h-0 w-full flex-1 place-items-center',
              compact ? '[--edge:1rem]' : 'my-4 [--edge:1.5rem]',
              !wide && 'max-w-[1200px]',
            )}
            style={{ '--score-ratio': image.width / image.height } as React.CSSProperties}
          >
            <div className="relative">
              <ScoreSheet pattern={pattern} image={image} eager />
              {track && rhythm ? (
                <>
                  <StrokeLane pattern={pattern} track={track} cells={cells} />
                  <Playhead pattern={pattern} track={track} className="w-[3.4%]" />
                  <CountIn pattern={pattern} />
                </>
              ) : (
                noArrows
              )}
            </div>
          </div>
          {rhythm && !compact ? <SymbolGuide rhythm={rhythm} className="pb-5" /> : null}
          {rhythm ? <StrokeOrder rhythm={rhythm} /> : null}
        </main>
        <WideDock
          {...dock}
          compact={compact}
          turned={turned}
          onExitWide={wide ? onExitWide : undefined}
        />
        {sheets}
      </div>
    );
  }

  return (
    <div className="min-screen flex flex-col">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-0.5 border-b border-slate-200 bg-white px-1">
        <IconButton label="뒤로" onClick={onBack}>
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </IconButton>
        <div className="min-w-0 flex-1">
          <h1 ref={titleRef} tabIndex={-1} className="outline-none">
            <span className="block truncate text-[13px] font-semibold leading-4 text-slate-600">
              {category.labelKo} · {pattern.timeSignature}
            </span>
            <span className="text-xl font-extrabold leading-[26px]">{exLabel(pattern)}</span>
            <span className="ml-2 text-[13px] font-semibold text-slate-600">{position}</span>
          </h1>
        </div>
        <IconButton label="크게 보기" onClick={openWide}>
          <Maximize2 className="h-[22px] w-[22px]" aria-hidden="true" />
        </IconButton>
        {favorite}
      </header>

      <main className="flex flex-1 flex-col">
        <section aria-label="악보" className="bg-white pb-3 pt-3.5">
          <div className="relative mx-auto max-w-[760px] overflow-hidden">
            <ScoreSheet pattern={pattern} image={image} eager />
            {track ? <Playhead pattern={pattern} track={track} /> : null}
          </div>
          {rhythm ? <SymbolGuide rhythm={rhythm} className="mt-2.5 short:hidden" /> : null}
        </section>
        {notes}
        <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center p-3 short:p-2">
          <section
            aria-label="스트로크"
            className="relative flex flex-1 flex-col rounded-[20px] bg-white px-2.5 pb-3.5 pt-2.5 short:pb-2.5 short:pt-1"
            style={{
              // 화살표가 지나치게 길쭉해지지 않는 선까지만 화면 높이를 채운다
              maxHeight: `calc(${Math.max(1, rows.length)} * clamp(152px, 19vh, 230px) + 24px)`,
            }}
          >
            {rhythm ? <StrokeGrid pattern={pattern} rows={rows} cells={cells} /> : noArrows}
            {rhythm ? <StrokeOrder rhythm={rhythm} /> : null}
            <CountIn pattern={pattern} />
          </section>
        </div>
      </main>

      <TransportDock {...dock} />
      {sheets}
    </div>
  );
}
