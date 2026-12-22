import { categoryById } from './strumCategories';
import type { CountingFeel, Difficulty, StrumPattern } from './strumTypes';

/** 화면에 보이는 한국어 라벨. 내부 enum 값을 그대로 노출하지 않는다. */
export const difficultyLabel: Record<Difficulty, string> = {
  beginner: '기초',
  intermediate: '중급',
  advanced: '응용',
};

export const countingFeelLabel: Record<CountingFeel, string> = {
  'straight-8': '8비트',
  'straight-16': '16비트',
  swing: '스윙',
  triplet: '셋잇단',
  compound: '겹박자',
};

export const difficultyRank: Record<Difficulty, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

/** 'Ex 04' */
export function exLabel(pattern: Pick<StrumPattern, 'exerciseNo'>): string {
  return `Ex ${String(pattern.exerciseNo).padStart(2, '0')}`;
}

/** '16비트 변형 Ex 04' */
export function exTitle(pattern: Pick<StrumPattern, 'exerciseNo' | 'categoryId'>): string {
  return `${categoryById[pattern.categoryId].labelKo} ${exLabel(pattern)}`;
}
