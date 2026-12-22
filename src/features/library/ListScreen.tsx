import { ChevronLeft, Heart, Search, SearchX, X } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import type { Query } from '../../app/routes';
import { IconButton } from '../../components/ui/IconButton';
import { Segmented } from '../../components/ui/Segmented';
import { getPatternById, getPatternsByCategory, strumPatterns } from '../../data/patterns';
import { categoryById, strumCategories } from '../../data/strumCategories';
import type { ListId, SortMode, StrumCategoryId, StrumPattern } from '../../data/strumTypes';
import { useFilteredPatterns } from '../../hooks/useFilteredPatterns';
import { cx } from '../../lib/cx';
import { PatternRow, type PatternRowActions } from './PatternRow';
import { SEARCH_INPUT_ID } from './searchFocus';

type ListScreenProps = PatternRowActions & {
  listId: ListId;
  query: Query;
  favorites: string[];
  favoriteSet: Set<string>;
  recentPatterns: string[];
  previewingId: string | null;
  onBack: () => void;
  onOpenSearch: () => void;
  onOpenHome: () => void;
  onQueryChange: (patch: Partial<Query>) => void;
};

const sortOptions: Array<{ value: SortMode; label: string }> = [
  { value: 'exercise', label: '번호순' },
  { value: 'difficulty', label: '쉬운 것부터' },
];

/** 패턴이 이보다 적으면 정렬·거르기 버튼이 자리만 차지한다 */
const CONTROLS_FROM = 5;

export function ListScreen(props: ListScreenProps) {
  const { listId } = props;
  if (listId === 'all') return <SearchList {...props} />;
  if (listId === 'favorites' || listId === 'recent') return <CollectionList {...props} />;
  return <RhythmList {...props} categoryId={listId} />;
}

/** 리듬 하나의 목록 */
function RhythmList(props: ListScreenProps & { categoryId: StrumCategoryId }) {
  const { categoryId, query, favoriteSet, recentPatterns, onQueryChange } = props;
  const category = categoryById[categoryId];
  const total = getPatternsByCategory(categoryId).length;
  const sortMode = query.sort ?? 'exercise';
  const onlyFavorites = Boolean(query.fav);
  const patterns = useFilteredPatterns({
    patterns: strumPatterns,
    categoryId,
    sortMode,
    only: onlyFavorites ? favoriteSet : undefined,
  });
  const latestId = recentPatterns.find((id) => getPatternById(id)?.categoryId === categoryId);

  return (
    <Frame
      {...props}
      title={<h1 className="truncate text-xl font-extrabold">{category.labelKo}</h1>}
    >
      <div className="px-1 pt-3.5">
        <p className="text-base font-medium leading-6 text-slate-700">{category.description}</p>
        <p className="mt-0.5 text-[15px] font-semibold leading-6 text-slate-600">
          {category.timeSignature} · 추천 빠르기 {category.recommendedBpm.default} · 패턴 {total}개
        </p>
      </div>
      {total >= CONTROLS_FROM ? (
        <div className="flex flex-wrap items-center gap-2 pt-3">
          <Segmented
            label="정렬"
            options={sortOptions}
            value={sortMode}
            onChange={(sort) => onQueryChange({ sort })}
            onCanvas
            className="w-[214px]"
          />
          <button
            type="button"
            aria-pressed={onlyFavorites}
            onClick={() => onQueryChange({ fav: !onlyFavorites })}
            className={cx(
              'flex h-12 items-center gap-1.5 rounded-xl px-3.5 text-[15px] font-bold transition-colors',
              onlyFavorites ? 'bg-rose-700 text-white' : 'bg-white text-slate-700',
            )}
          >
            <Heart
              className={cx('h-[18px] w-[18px]', onlyFavorites && 'fill-current')}
              aria-hidden="true"
            />
            즐겨찾기만
          </button>
        </div>
      ) : null}
      {patterns.length > 0 ? (
        <Rows {...props} patterns={patterns} latestId={latestId} />
      ) : (
        <Empty
          icon={<Heart className="h-9 w-9" aria-hidden="true" />}
          title="이 리듬에는 아직 즐겨찾기가 없어요"
          action={{ label: '모두 보기', onClick: () => onQueryChange({ fav: false }) }}
        />
      )}
    </Frame>
  );
}

/** 즐겨찾기 / 최근 연습 */
function CollectionList(props: ListScreenProps) {
  const { listId, favorites, recentPatterns, onOpenHome } = props;
  const isFavorites = listId === 'favorites';
  const ids = isFavorites ? favorites : recentPatterns;
  const patterns = ids
    .map((id) => getPatternById(id))
    .filter((pattern): pattern is StrumPattern => Boolean(pattern));

  return (
    <Frame
      {...props}
      title={
        <h1 className="truncate text-xl font-extrabold">
          {isFavorites ? '즐겨찾기' : '최근 연습'}{' '}
          <span className="text-base font-semibold text-slate-600">{patterns.length}</span>
        </h1>
      }
    >
      {patterns.length > 0 ? (
        <Rows {...props} patterns={patterns} showRhythm />
      ) : (
        <Empty
          icon={<Heart className="h-9 w-9" aria-hidden="true" />}
          title={isFavorites ? '아직 즐겨찾기가 없어요' : '아직 연습한 패턴이 없어요'}
          description={
            isFavorites
              ? '연습하다가 하트를 누르면 여기에 모여요.'
              : '리듬을 골라 연습을 시작하면 여기에 남아요.'
          }
          action={{ label: '리듬 고르기', onClick: onOpenHome }}
        />
      )}
    </Frame>
  );
}

/** 전체 목록 겸 찾기 */
function SearchList(props: ListScreenProps) {
  const { query, onQueryChange } = props;
  const term = query.q ?? '';
  const patterns = useFilteredPatterns({ patterns: strumPatterns, searchTerm: term });
  const groups = useMemo(
    () =>
      strumCategories.map((category) => ({
        category,
        patterns: getPatternsByCategory(category.id),
      })),
    [],
  );

  const searchField = (
    <div className="relative flex min-w-0 flex-1 items-center">
      <h1 className="sr-only">{term ? '검색 결과' : '전체 패턴'}</h1>
      <Search
        className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-600"
        aria-hidden="true"
      />
      <input
        id={SEARCH_INPUT_ID}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={term}
        onChange={(event) => onQueryChange({ q: event.target.value })}
        // 폰에서 "검색"을 누르면 키보드를 내려 결과가 보이게 한다
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur();
        }}
        placeholder="리듬 이름이나 번호로 찾기"
        aria-label="리듬 찾기"
        className="h-11 w-full rounded-full bg-slate-100 pl-11 pr-11 text-base placeholder:text-slate-600 [&::-webkit-search-cancel-button]:hidden"
      />
      {term ? (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={() => {
            onQueryChange({ q: '' });
            document.getElementById(SEARCH_INPUT_ID)?.focus();
          }}
          className="absolute right-0 grid h-11 w-11 place-items-center text-slate-600"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );

  return (
    <Frame {...props} title={searchField} hideSearch>
      {!term ? (
        groups.map(({ category, patterns: group }) => (
          <section key={category.id} aria-labelledby={`group-${category.id}`}>
            <h2 id={`group-${category.id}`} className="px-1 pt-5 text-lg font-extrabold">
              {category.labelKo}{' '}
              <span className="text-[15px] font-semibold text-slate-600">
                {category.timeSignature} · {group.length}개
              </span>
            </h2>
            <Rows {...props} patterns={group} headingLevel={3} />
          </section>
        ))
      ) : patterns.length > 0 ? (
        <>
          <p role="status" className="px-1 pt-3.5 text-[15px] font-semibold text-slate-600">
            {patterns.length}개를 찾았어요
          </p>
          <Rows {...props} patterns={patterns} showRhythm />
        </>
      ) : (
        <Empty
          icon={<SearchX className="h-9 w-9" aria-hidden="true" />}
          title={`‘${term.trim()}’에 맞는 패턴이 없어요`}
          description="셔플, 3/4, 12번, 셋잇단처럼 리듬 이름이나 박자, 번호로 찾아보세요."
          action={{ label: '검색어 지우기', onClick: () => onQueryChange({ q: '' }) }}
        />
      )}
    </Frame>
  );
}

type RowsProps = Pick<
  ListScreenProps,
  'favoriteSet' | 'previewingId' | 'onOpen' | 'onPreview' | 'onToggleFavorite'
> & {
  patterns: StrumPattern[];
  latestId?: string;
  showRhythm?: boolean;
  headingLevel?: 2 | 3;
};

function Rows({
  patterns,
  latestId,
  showRhythm,
  headingLevel = 2,
  favoriteSet,
  previewingId,
  onOpen,
  onPreview,
  onToggleFavorite,
}: RowsProps) {
  return (
    <div className="grid gap-2 pt-3 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
      {patterns.map((pattern) => (
        <PatternRow
          key={pattern.id}
          pattern={pattern}
          showRhythm={showRhythm}
          isFavorite={favoriteSet.has(pattern.id)}
          isLatest={pattern.id === latestId}
          isPreviewing={previewingId === pattern.id}
          headingLevel={headingLevel}
          onOpen={onOpen}
          onPreview={onPreview}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  );
}

type FrameProps = {
  title: ReactNode;
  hideSearch?: boolean;
  onBack: () => void;
  onOpenSearch: () => void;
  children: ReactNode;
};

function Frame({ title, hideSearch, onBack, onOpenSearch, children }: FrameProps) {
  return (
    <div className="min-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="edge-x mx-auto flex h-14 max-w-[1200px] items-center gap-0.5 [--edge:0.25rem]">
          <IconButton label="뒤로" onClick={onBack}>
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </IconButton>
          <div className="flex min-w-0 flex-1 items-center pr-2">{title}</div>
          {hideSearch ? null : (
            <IconButton label="찾기" onClick={onOpenSearch}>
              <Search className="h-[22px] w-[22px]" aria-hidden="true" />
            </IconButton>
          )}
        </div>
      </header>
      <main className="edge-x mx-auto max-w-[1200px] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  );
}

type EmptyProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  action: { label: string; onClick: () => void };
};

function Empty({ icon, title, description, action }: EmptyProps) {
  return (
    <div className="mt-3 flex flex-col items-center rounded-[20px] bg-white px-6 py-12 text-center">
      <span className="text-slate-400">{icon}</span>
      <p className="mt-4 text-lg font-bold">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-xs text-[15px] leading-6 text-slate-600">{description}</p>
      ) : null}
      <button
        type="button"
        onClick={action.onClick}
        className="mt-5 h-12 rounded-full bg-brand px-6 text-base font-bold text-white hover:bg-brand-deep"
      >
        {action.label}
      </button>
    </div>
  );
}
