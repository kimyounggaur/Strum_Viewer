import { describe, expect, it } from 'vitest';
import type { StrumCategoryId } from '../data/strumTypes';
import { buildHash, parseHash, routeKey, type Query, type Route } from './routes';

const validators = {
  isCategoryId: (id: string): id is StrumCategoryId => ['shuffle', 'slow-rock'].includes(id),
  isPatternId: (id: string) => ['shuffle_ex03', 'slow-rock_ex01'].includes(id),
};

describe('parseHash', () => {
  it.each([
    ['', { name: 'home' }],
    ['#', { name: 'home' }],
    ['#/', { name: 'home' }],
    ['#/c/all', { name: 'list', listId: 'all' }],
    ['#/c/favorites', { name: 'list', listId: 'favorites' }],
    ['#/c/recent', { name: 'list', listId: 'recent' }],
    ['#/c/shuffle', { name: 'list', listId: 'shuffle' }],
    ['#/p/shuffle_ex03', { name: 'pattern', patternId: 'shuffle_ex03' }],
  ])('%s', (hash, route) => {
    expect(parseHash(hash, validators).route).toEqual(route);
  });

  it('없는 리듬·패턴은 홈으로', () => {
    expect(parseHash('#/c/nope', validators).route).toEqual({ name: 'home' });
    expect(parseHash('#/p/nope_ex99', validators).route).toEqual({ name: 'home' });
    expect(parseHash('#/x/y', validators).route).toEqual({ name: 'home' });
  });

  it('쿼리: 한글 검색어, 정렬, 즐겨찾기만, 크게 보기', () => {
    expect(parseHash('#/c/all?q=%EC%8A%AC%EB%A1%9C%EC%9A%B0', validators).query).toEqual({
      q: '슬로우',
    });
    expect(parseHash('#/c/shuffle?sort=difficulty&fav=1', validators).query).toEqual({
      sort: 'difficulty',
      fav: true,
    });
    expect(parseHash('#/p/shuffle_ex03?view=wide', validators).query).toEqual({ wide: true });
  });

  it('예전 주소도 열린다: 없어진 정렬은 무시, 홈 검색은 찾기 화면으로', () => {
    expect(parseHash('#/c/all?sort=recent', validators).query).toEqual({});
    expect(parseHash('#/?q=ex03', validators)).toEqual({
      route: { name: 'list', listId: 'all' },
      query: { q: 'ex03' },
    });
  });

  it('깨진 인코딩에도 죽지 않는다', () => {
    expect(() => parseHash('#/p/%E0%A4%A', validators)).not.toThrow();
  });
});

describe('buildHash', () => {
  it('기본값은 생략', () => {
    expect(buildHash({ name: 'home' })).toBe('#/');
    expect(
      buildHash({ name: 'home' }, { q: '  ', sort: 'exercise', fav: false, wide: false }),
    ).toBe('#/');
  });

  it('왕복(round-trip)', () => {
    const cases: Array<[Route, Query]> = [
      [
        { name: 'list', listId: 'slow-rock' },
        { sort: 'difficulty', fav: true },
      ],
      [{ name: 'pattern', patternId: 'shuffle_ex03' }, { wide: true }],
      [{ name: 'list', listId: 'all' }, { q: '슬로우 락 ex03' }],
    ];
    for (const [route, query] of cases) {
      expect(parseHash(buildHash(route, query), validators)).toEqual({ route, query });
    }
  });

  it('화면 키는 쿼리를 빼서, 크게 보기로 들어가도 같은 화면으로 본다', () => {
    const { route } = parseHash('#/p/shuffle_ex03?view=wide', validators);
    expect(routeKey(route)).toBe('#/p/shuffle_ex03');
  });
});
