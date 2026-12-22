import { useCallback, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { unlockAudio } from '../audio/audioContext';
import { exTitle } from '../data/labels';
import { getPatternById } from '../data/patterns';
import { categoryById } from '../data/strumCategories';
import type { ListId, StrumPattern } from '../data/strumTypes';
import { HomeScreen } from '../features/home/HomeScreen';
import { ListScreen } from '../features/library/ListScreen';
import { focusSearchInput } from '../features/library/searchFocus';
import { requestAutoPlay } from '../features/practice/autoPlay';
import { PracticeScreen } from '../features/practice/PracticeScreen';
import { useFavorites } from '../hooks/useFavorites';
import { usePreview } from '../hooks/usePreview';
import { useRecentPatterns } from '../hooks/useRecentPatterns';
import { routeKey, type Route } from './routes';
import { getLastNavigationType, useHashRoute } from './useHashRoute';
import { useScrollRestoration } from './useScrollRestoration';

const APP_NAME = 'Strum Viewer';

/** 화면 상태는 모두 URL(해시)에서 유도한다 → 새로고침·뒤로가기·링크 공유가 동작한다. */
function App() {
  const { route, query, navigate, setQuery, back } = useHashRoute();
  const { favorites, favoriteSet, isFavorite, toggleFavorite } = useFavorites();
  const { recentPatterns, rememberPattern } = useRecentPatterns();
  const { previewingId, toggle: togglePreview, stop: stopPreview } = usePreview();

  // 주소의 패턴 id는 parseHash가 실제로 있는 것만 통과시킨다
  const patternId = route.name === 'pattern' ? route.patternId : undefined;
  const pattern = getPatternById(patternId);
  const wide = Boolean(patternId && query.wide);

  const screenKey = routeKey(route);
  useScrollRestoration(screenKey);

  // 연습 화면에서 뒤로 돌아오면 열었던 줄로 포커스를 돌려준다(키보드·스크린리더 사용자).
  const lastOpenedRef = useRef<string | null>(null);
  useEffect(() => {
    if (route.name === 'pattern' || getLastNavigationType() !== 'pop') return;
    const id = lastOpenedRef.current;
    if (!id) return;
    document
      .querySelector<HTMLElement>(`[data-open-pattern="${CSS.escape(id)}"]`)
      ?.focus({ preventScroll: true });
  }, [route.name, screenKey]);

  // 연습 화면을 열면(링크로 바로 들어온 경우 포함) 최근 연습에 기록
  useEffect(() => {
    if (patternId) rememberPattern(patternId);
  }, [patternId, rememberPattern]);

  // 목록을 벗어나면 미리듣기를 멈춘다
  useEffect(() => stopPreview, [screenKey, stopPreview]);

  useEffect(() => {
    document.title = `${titleOf(route)} · ${APP_NAME}`;
  }, [route]);

  // 크게 보기 중에 이전/다음으로 옮긴 뒤 뒤로 나오면, 열었던 패턴이 아니라 보고 있던 패턴에 남는다.
  const lastWideRef = useRef<string | null>(null);
  useEffect(() => {
    const lastWide = lastWideRef.current;
    lastWideRef.current = wide ? (patternId ?? null) : null;
    if (!wide && lastWide && patternId && patternId !== lastWide) {
      if (getLastNavigationType() === 'pop') {
        navigate({ name: 'pattern', patternId: lastWide }, {}, { replace: true });
      }
    }
  }, [navigate, patternId, wide]);

  const openHome = useCallback(() => navigate({ name: 'home' }), [navigate]);
  const openList = useCallback((listId: ListId) => navigate({ name: 'list', listId }), [navigate]);
  const openSearch = useCallback(() => {
    flushSync(() => navigate({ name: 'list', listId: 'all' }));
    focusSearchInput();
  }, [navigate]);

  const openPattern = useCallback(
    (id: string) => {
      lastOpenedRef.current = id;
      navigate({ name: 'pattern', patternId: id });
    },
    [navigate],
  );
  const playPattern = useCallback(
    (id: string) => {
      // 소리 허용은 누른 동작 안에서 받아야 한다. 재생은 연습 화면이 열린 다음 시작한다.
      void unlockAudio();
      requestAutoPlay(id);
      openPattern(id);
    },
    [openPattern],
  );
  // 이전/다음은 기록을 쌓지 않는다(뒤로가기 한 번에 목록으로)
  const openNeighbor = useCallback(
    (id: string) => {
      lastOpenedRef.current = id;
      navigate({ name: 'pattern', patternId: id }, { wide }, { replace: true });
    },
    [navigate, wide],
  );

  const enterWide = useCallback(() => {
    if (patternId) navigate({ name: 'pattern', patternId }, { wide: true });
  }, [navigate, patternId]);
  const exitWide = useCallback(() => {
    if (patternId) back({ name: 'pattern', patternId });
  }, [back, patternId]);

  const previewPattern = useCallback(
    (target: StrumPattern) => void togglePreview(target),
    [togglePreview],
  );

  if (pattern) {
    return (
      <PracticeScreen
        pattern={pattern}
        wide={wide}
        isFavorite={isFavorite(pattern.id)}
        onToggleFavorite={toggleFavorite}
        onBack={() => back({ name: 'list', listId: pattern.categoryId })}
        onOpenPattern={openNeighbor}
        onEnterWide={enterWide}
        onExitWide={exitWide}
      />
    );
  }

  if (route.name === 'list') {
    return (
      <ListScreen
        key={route.listId}
        listId={route.listId}
        query={query}
        favorites={favorites}
        favoriteSet={favoriteSet}
        recentPatterns={recentPatterns}
        previewingId={previewingId}
        onBack={() => back({ name: 'home' })}
        onOpenHome={openHome}
        onOpenSearch={openSearch}
        onQueryChange={setQuery}
        onOpen={openPattern}
        onPreview={previewPattern}
        onToggleFavorite={toggleFavorite}
      />
    );
  }

  return (
    <HomeScreen
      recentPatterns={recentPatterns}
      favoriteCount={favorites.length}
      onOpenPattern={openPattern}
      onPlayPattern={playPattern}
      onOpenList={openList}
      onOpenSearch={openSearch}
    />
  );
}

function titleOf(route: Route): string {
  if (route.name === 'pattern') {
    const pattern = getPatternById(route.patternId);
    return pattern ? exTitle(pattern) : '연습';
  }
  if (route.name === 'home') return '스트럼 연습';
  switch (route.listId) {
    case 'all':
      return '전체 패턴';
    case 'favorites':
      return '즐겨찾기';
    case 'recent':
      return '최근 연습';
    default:
      return categoryById[route.listId].labelKo;
  }
}

export default App;
