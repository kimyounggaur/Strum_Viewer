import { Heart, Play, Square } from 'lucide-react';
import { memo, useMemo } from 'react';
import { buildHash } from '../../app/routes';
import { AppLink } from '../../components/ui/AppLink';
import { difficultyLabel, exLabel, exTitle } from '../../data/labels';
import { categoryById } from '../../data/strumCategories';
import type { StrumPattern } from '../../data/strumTypes';
import { cx } from '../../lib/cx';
import { scoreTrackOf } from '../../lib/scoreTrack';
import { Playhead } from '../practice/Playhead';
import { ScoreSheet } from '../practice/ScoreSheet';

export type PatternRowActions = {
  onOpen: (patternId: string) => void;
  onPreview: (pattern: StrumPattern) => void;
  onToggleFavorite: (patternId: string) => void;
};

type PatternRowProps = PatternRowActions & {
  pattern: StrumPattern;
  /** 여러 리듬이 섞인 목록이면 리듬 이름도 보인다 */
  showRhythm?: boolean;
  isFavorite: boolean;
  /** 마지막으로 연습한 패턴 */
  isLatest?: boolean;
  isPreviewing: boolean;
  headingLevel: 2 | 3;
};

/**
 * 목록 한 줄. 악보가 폭을 다 쓰고, 어디를 눌러도 연습 화면이 열린다.
 * 리듬 묶음 전체에 같은 정보(박자·추천 빠르기)는 여기서 되풀이하지 않는다.
 */
export const PatternRow = memo(function PatternRow({
  pattern,
  showRhythm = false,
  isFavorite,
  isLatest = false,
  isPreviewing,
  headingLevel,
  onOpen,
  onPreview,
  onToggleFavorite,
}: PatternRowProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const title = exTitle(pattern);
  const track = useMemo(() => scoreTrackOf(pattern), [pattern]);

  return (
    <article
      className={cx(
        'relative rounded-2xl bg-white pb-3 pl-3.5 pr-1.5 pt-1 transition-shadow hover:shadow-[0_6px_20px_rgba(15,23,42,0.08)]',
        isPreviewing
          ? 'shadow-[inset_0_0_0_2px_#c2410c]'
          : isLatest && 'shadow-[inset_0_0_0_2px_#0f766e]',
      )}
    >
      <div className="flex h-12 items-center">
        <Heading className="min-w-0 truncate text-lg font-extrabold">
          <AppLink
            to={buildHash({ name: 'pattern', patternId: pattern.id })}
            onNavigate={() => onOpen(pattern.id)}
            data-open-pattern={pattern.id}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-teal-400"
          >
            {showRhythm ? (
              <span className="mr-1.5 text-base font-bold">
                {categoryById[pattern.categoryId].labelKo}
              </span>
            ) : null}
            {exLabel(pattern)}
          </AppLink>
        </Heading>
        <span className="ml-2 shrink-0 text-sm font-semibold text-slate-600">
          {difficultyLabel[pattern.difficulty]}
        </span>
        {isLatest ? (
          <span className="ml-2 shrink-0 rounded-full bg-brand-soft px-2 py-1 text-[13px] font-bold leading-none text-brand-deep">
            최근 연습
          </span>
        ) : null}
        <span className="flex-1" />
        {pattern.rhythm ? (
          <button
            type="button"
            aria-label={isPreviewing ? `${title} 미리듣기 멈춤` : `${title} 미리듣기`}
            onClick={() => onPreview(pattern)}
            className="relative z-10 grid h-12 w-12 shrink-0 place-items-center"
          >
            <span
              className={cx(
                'grid h-9 w-9 place-items-center rounded-full transition-colors',
                isPreviewing ? 'bg-now text-white' : 'bg-brand-soft text-brand-deep',
              )}
            >
              {isPreviewing ? (
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-[18px] w-[18px] fill-current" aria-hidden="true" />
              )}
            </span>
          </button>
        ) : null}
        <button
          type="button"
          aria-label={`${title} 즐겨찾기`}
          aria-pressed={isFavorite}
          onClick={() => onToggleFavorite(pattern.id)}
          className={cx(
            'relative z-10 grid h-12 w-11 shrink-0 place-items-center',
            isFavorite ? 'text-rose-700' : 'text-slate-600',
          )}
        >
          <Heart
            className={cx('h-[22px] w-[22px]', isFavorite && 'fill-current')}
            aria-hidden="true"
          />
        </button>
      </div>
      <div className="relative mr-2 overflow-hidden">
        <ScoreSheet pattern={pattern} image={pattern.thumb} decorative />
        {isPreviewing && track ? (
          <Playhead
            pattern={pattern}
            track={track}
            region={pattern.score?.region}
            className="!w-4"
          />
        ) : null}
      </div>
    </article>
  );
});
