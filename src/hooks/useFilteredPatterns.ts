import { useMemo } from 'react';
import { difficultyRank } from '../data/labels';
import { matchesQuery, tokenize } from '../lib/search';
import { categoryById } from '../data/strumCategories';
import type { SortMode, StrumCategoryId, StrumPattern } from '../data/strumTypes';

type FilterArgs = {
  patterns: StrumPattern[];
  searchTerm?: string;
  categoryId?: StrumCategoryId | 'all';
  sortMode?: SortMode;
  /** 주면 이 안에 있는 패턴만 남긴다(즐겨찾기만 보기) */
  only?: Set<string>;
};

/** 리듬·검색어·즐겨찾기로 거르고 번호순 또는 쉬운 것부터 늘어놓는다. */
export function useFilteredPatterns({
  patterns,
  searchTerm = '',
  categoryId = 'all',
  sortMode = 'exercise',
  only,
}: FilterArgs): StrumPattern[] {
  return useMemo(() => {
    const tokens = tokenize(searchTerm);
    return patterns
      .filter(
        (pattern) =>
          (categoryId === 'all' || pattern.categoryId === categoryId) &&
          (!only || only.has(pattern.id)) &&
          matchesQuery(pattern, categoryById[pattern.categoryId], tokens),
      )
      .sort((a, b) => {
        const byLevel =
          sortMode === 'difficulty'
            ? difficultyRank[a.difficulty] - difficultyRank[b.difficulty]
            : 0;
        return byLevel || a.exerciseNo - b.exerciseNo;
      });
  }, [categoryId, only, patterns, searchTerm, sortMode]);
}
