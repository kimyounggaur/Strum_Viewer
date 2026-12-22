import { ChevronRight, Clock, Heart, Play, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { buildHash } from '../../app/routes';
import { Logo } from '../../components/brand/Logo';
import { AppLink } from '../../components/ui/AppLink';
import { difficultyLabel, exLabel, exTitle } from '../../data/labels';
import { getPatternById, patternCountByCategory, strumPatterns } from '../../data/patterns';
import { starterPatternId } from '../../data/starter';
import { categoryById, strumCategories } from '../../data/strumCategories';
import type { ListId, StrumPattern } from '../../data/strumTypes';
import { startingBpm } from '../../hooks/useTransport';
import { ScoreSheet } from '../practice/ScoreSheet';

type HomeScreenProps = {
  recentPatterns: string[];
  favoriteCount: number;
  onOpenPattern: (patternId: string) => void;
  /** 열자마자 재생 */
  onPlayPattern: (patternId: string) => void;
  onOpenList: (listId: ListId) => void;
  onOpenSearch: () => void;
};

/** 홈: 이어서 연습 → 리듬 고르기. 패턴 목록은 리듬을 고른 다음에 보인다. */
export function HomeScreen({
  recentPatterns,
  favoriteCount,
  onOpenPattern,
  onPlayPattern,
  onOpenList,
  onOpenSearch,
}: HomeScreenProps) {
  const last = recentPatterns.map((id) => getPatternById(id)).find(Boolean);
  const featured = last ?? getPatternById(starterPatternId);

  return (
    <div className="min-screen">
      <div className="edge-x mx-auto max-w-[1040px] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex h-14 items-center gap-2.5 px-1">
          <Logo className="h-8 w-8" />
          <h1 className="text-[19px] font-extrabold">Strum Viewer</h1>
        </header>

        <main className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-8">
          <div>
            <AppLink
              to={buildHash({ name: 'list', listId: 'all' })}
              onNavigate={onOpenSearch}
              className="flex h-[52px] items-center gap-2.5 rounded-full bg-white px-4 text-base text-slate-600 shadow-[inset_0_0_0_1px_#cbd5e1]"
            >
              <Search className="h-[22px] w-[22px]" aria-hidden="true" />
              리듬 이름이나 번호로 찾기
            </AppLink>

            {featured ? (
              <FeaturedCard
                key={featured.id}
                pattern={featured}
                title={last ? '이어서 연습' : '처음이라면 여기서 시작해요'}
                onOpen={onOpenPattern}
                onPlay={onPlayPattern}
              />
            ) : null}

            {last || favoriteCount > 0 ? (
              <nav aria-label="내 연습" className="grid grid-cols-2 gap-2 pt-2.5">
                <Shortcut
                  listId="favorites"
                  icon={
                    <Heart className="h-5 w-5 fill-rose-700 text-rose-700" aria-hidden="true" />
                  }
                  label="즐겨찾기"
                  count={favoriteCount}
                  onOpen={onOpenList}
                />
                <Shortcut
                  listId="recent"
                  icon={<Clock className="h-5 w-5 text-brand" aria-hidden="true" />}
                  label="최근 연습"
                  count={recentPatterns.length}
                  onOpen={onOpenList}
                />
              </nav>
            ) : null}
          </div>

          <section aria-labelledby="rhythms" className="pt-5 lg:pt-0">
            <div className="flex items-baseline justify-between px-1">
              <h2 id="rhythms" className="text-lg font-extrabold">
                리듬 고르기
              </h2>
              <span className="text-sm font-semibold text-slate-600">
                {strumCategories.length}가지 · 패턴 {strumPatterns.length}개
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-2 pt-2.5 sm:grid-cols-3 sm:gap-3">
              {strumCategories.map((category) => (
                <li key={category.id}>
                  <AppLink
                    to={buildHash({ name: 'list', listId: category.id })}
                    onNavigate={() => onOpenList(category.id)}
                    className="flex min-h-16 items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 transition-shadow hover:shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
                  >
                    <span
                      className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl text-sm font-extrabold"
                      style={{ background: category.tile.background, color: category.tile.text }}
                    >
                      {category.timeSignature}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-bold leading-[21px]">
                        {category.labelKo}
                      </span>
                      <span className="block text-sm font-semibold leading-[18px] text-slate-600">
                        {patternCountByCategory[category.id] ?? 0}개
                      </span>
                    </span>
                  </AppLink>
                </li>
              ))}
              <li className="sm:col-span-3">
                <AppLink
                  to={buildHash({ name: 'list', listId: 'all' })}
                  onNavigate={() => onOpenList('all')}
                  className="flex h-full min-h-16 items-center justify-center gap-1 rounded-2xl text-[15px] font-bold text-slate-700 shadow-[inset_0_0_0_1.5px_#94a3b8] hover:bg-white"
                >
                  전체 {strumPatterns.length}개 보기
                  <ChevronRight className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                </AppLink>
              </li>
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}

type FeaturedCardProps = {
  pattern: StrumPattern;
  title: string;
  onOpen: (patternId: string) => void;
  onPlay: (patternId: string) => void;
};

function FeaturedCard({ pattern, title, onOpen, onPlay }: FeaturedCardProps) {
  const [bpm] = useState(() => startingBpm(pattern));
  return (
    <section aria-labelledby="featured" className="pt-5">
      <h2 id="featured" className="px-1 text-lg font-extrabold">
        {title}
      </h2>
      <div className="relative mt-2 rounded-[20px] bg-white p-3.5">
        <div className="flex items-center gap-3">
          <h3 className="min-w-0 flex-1">
            <AppLink
              to={buildHash({ name: 'pattern', patternId: pattern.id })}
              onNavigate={() => onOpen(pattern.id)}
              data-open-pattern={pattern.id}
              className="block after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-teal-400"
            >
              <span className="block text-[15px] font-semibold leading-5 text-slate-600">
                {categoryById[pattern.categoryId].labelKo}
              </span>
              <span className="text-2xl font-extrabold leading-8">{exLabel(pattern)}</span>
              <span className="ml-2 text-[15px] font-semibold text-slate-600">
                {bpm} BPM · {difficultyLabel[pattern.difficulty]}
              </span>
            </AppLink>
          </h3>
          <button
            type="button"
            aria-label={`${exTitle(pattern)} 바로 재생`}
            onClick={() => onPlay(pattern.id)}
            className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand text-white shadow-[0_6px_14px_rgba(15,118,110,0.26)] hover:bg-brand-deep"
          >
            <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
          </button>
        </div>
        <ScoreSheet pattern={pattern} image={pattern.thumb} eager decorative className="mt-2" />
      </div>
    </section>
  );
}

type ShortcutProps = {
  listId: ListId;
  icon: ReactNode;
  label: string;
  count: number;
  onOpen: (listId: ListId) => void;
};

function Shortcut({ listId, icon, label, count, onOpen }: ShortcutProps) {
  return (
    <AppLink
      to={buildHash({ name: 'list', listId })}
      onNavigate={() => onOpen(listId)}
      className="flex h-12 items-center gap-2 rounded-2xl bg-white px-3.5 text-[15px] font-bold hover:shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
    >
      {icon}
      <span className="flex-1">{label}</span>
      <span className="text-slate-600">{count}</span>
    </AppLink>
  );
}
