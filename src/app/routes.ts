import type { ListId, SortMode, StrumCategoryId } from '../data/strumTypes';

/**
 * 해시 라우트.
 *   #/                          홈
 *   #/c/<리듬 id>               리듬별 목록     ?sort=difficulty&fav=1
 *   #/c/all                     전체 목록·찾기  ?q=<검색어>
 *   #/c/favorites | #/c/recent  즐겨찾기·최근 연습
 *   #/p/<patternId>             연습            ?view=wide (크게 보기)
 * 해시 방식이라 정적 호스팅(Vercel 등)에 rewrite 설정 없이 새로고침·링크 공유가 된다.
 */
export type Route =
  { name: 'home' } | { name: 'list'; listId: ListId } | { name: 'pattern'; patternId: string };

export type Query = {
  /** 검색어 */
  q?: string;
  sort?: SortMode;
  /** 즐겨찾기만 */
  fav?: boolean;
  /** 크게 보기 */
  wide?: boolean;
};

export type RouteValidators = {
  isCategoryId: (id: string) => id is StrumCategoryId;
  isPatternId: (id: string) => boolean;
};

const collections = new Set<string>(['all', 'favorites', 'recent']);

export function parseHash(
  hash: string,
  { isCategoryId, isPatternId }: RouteValidators,
): { route: Route; query: Query } {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const [pathPart = '', queryPart = ''] = raw.split('?', 2);
  const segments = pathPart.split('/').filter(Boolean).map(safeDecode);
  const params = new URLSearchParams(queryPart);

  const query: Query = {};
  const q = params.get('q');
  if (q) query.q = q;
  if (params.get('sort') === 'difficulty') query.sort = 'difficulty';
  if (params.get('fav') === '1') query.fav = true;
  if (params.get('view') === 'wide') query.wide = true;

  const [kind, id] = segments;
  let route: Route = { name: 'home' };
  if (kind === 'c' && id && (collections.has(id) || isCategoryId(id))) {
    route = { name: 'list', listId: id as ListId };
  } else if (kind === 'p' && id && isPatternId(id)) {
    route = { name: 'pattern', patternId: id };
  } else if (!kind && query.q) {
    // 예전 주소(홈에서 바로 검색)로 공유된 링크
    route = { name: 'list', listId: 'all' };
  }
  return { route, query };
}

export function buildHash(route: Route, query: Query = {}): string {
  let path = '/';
  if (route.name === 'list') path = `/c/${encodeURIComponent(route.listId)}`;
  if (route.name === 'pattern') path = `/p/${encodeURIComponent(route.patternId)}`;

  const params = new URLSearchParams();
  if (query.q && query.q.trim()) params.set('q', query.q);
  if (query.sort && query.sort !== 'exercise') params.set('sort', query.sort);
  if (query.fav) params.set('fav', '1');
  if (query.wide) params.set('view', 'wide');
  const search = params.toString();
  return `#${path}${search ? `?${search}` : ''}`;
}

/** 스크롤 위치 저장 등에 쓰는 "화면" 키 (쿼리 제외) */
export function routeKey(route: Route): string {
  return buildHash(route);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
