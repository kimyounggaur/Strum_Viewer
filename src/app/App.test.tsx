// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exLabel, exTitle } from '../data/labels';
import { strumPatterns } from '../data/patterns';
import App from './App';

/** 화면 크기 조건(가로로 든 폰 등)이 맞는지. 기본은 세로로 든 폰 */
let landscape = false;

beforeEach(() => {
  landscape = false;
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  window.matchMedia = ((query: string) => ({
    matches: landscape
      ? query.includes('landscape') || query.includes('max-height')
      : query.includes('portrait'),
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

function open(hash: string) {
  window.history.replaceState(null, '', `/${hash}`);
  return render(<App />);
}

/** jsdom의 뒤로가기는 비동기라 popstate를 기다린다 */
async function pressBack() {
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  );
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: '뒤로' }));
    await popped;
  });
}

describe('홈', () => {
  it('처음 온 사람에게는 시작할 패턴을, 연습한 사람에게는 하던 패턴을 보인다', () => {
    const { unmount } = open('#/');
    expect(screen.getByRole('heading', { name: '처음이라면 여기서 시작해요' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: '내 연습' })).toBeNull();
    unmount();

    window.localStorage.setItem('lesson-designer-strum-recent', '["shuffle_ex02"]');
    open('#/');
    expect(screen.getByRole('heading', { name: '이어서 연습' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '셔플 Ex 02 바로 재생' })).toBeTruthy();
  });

  it('리듬 → 패턴 → 다음 → 뒤로 한 번에 목록', async () => {
    open('#/');
    fireEvent.click(screen.getByRole('link', { name: /셔플/ }));
    expect(screen.getAllByRole('article')).toHaveLength(6);

    fireEvent.click(screen.getByRole('link', { name: 'Ex 02' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Ex 02');
    fireEvent.click(screen.getByRole('button', { name: '다음' }));
    expect(window.location.hash).toBe('#/p/shuffle_ex03');

    await pressBack();
    expect(window.location.hash).toBe('#/c/shuffle');
    expect(within(screen.getByRole('main')).getByText('최근 연습').closest('article')).toBe(
      screen.getByRole('link', { name: 'Ex 03' }).closest('article'),
    );
  });
});

describe('목록', () => {
  it('즐겨찾기만 보기와 빈 화면', () => {
    open('#/c/slow-rock');
    fireEvent.click(screen.getByRole('button', { name: '슬로우 락 Ex 05 즐겨찾기' }));
    fireEvent.click(screen.getByRole('button', { name: '즐겨찾기만' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '슬로우 락 Ex 05 즐겨찾기' }));
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: '모두 보기' }));
    expect(screen.getAllByRole('article')).toHaveLength(12);
  });

  it('찾기: 결과 수를 알리고, 없으면 안내한다', () => {
    open('#/c/all');
    const input = screen.getByRole('searchbox', { name: '리듬 찾기' });
    fireEvent.change(input, { target: { value: '슬로우 락 3' } });
    expect(screen.getByRole('status').textContent).toBe('1개를 찾았어요');
    fireEvent.change(input, { target: { value: '없는말' } });
    expect(screen.getByText('‘없는말’에 맞는 패턴이 없어요')).toBeTruthy();
  });
});

describe('연습 화면', () => {
  /** 칸 안에 그려진 화살표 수 */
  const arrowsIn = (root: Element) => root.querySelectorAll('svg[viewBox="0 0 24 46"]').length;

  it.each(strumPatterns.map((pattern) => [pattern.id, pattern] as const))(
    '%s: 세로·가로 모두 스트로크마다 화살표가 하나씩',
    (_, pattern) => {
      const strokes = pattern.rhythm!.strokes.length;
      const portrait = open(`#/p/${pattern.id}`);
      expect(arrowsIn(screen.getByRole('region', { name: '스트로크' }))).toBe(strokes);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(exLabel(pattern));
      portrait.unmount();

      landscape = true;
      open(`#/p/${pattern.id}`);
      expect(arrowsIn(document.querySelector('.score-fit')!)).toBe(strokes);
      expect(screen.getByRole('img', { name: `${exTitle(pattern)} 악보` })).toBeTruthy();
    },
  );

  it('빠르기: 누를 때마다 2씩, 추천과 다르면 추천 값을 함께 보인다', () => {
    open('#/p/shuffle_ex02');
    const tempo = within(screen.getByRole('group', { name: '빠르기' }));
    expect(tempo.getByRole('button', { name: /96 ?BPM.*추천 빠르기.*자세히 조절/ })).toBeTruthy();
    fireEvent.click(tempo.getByRole('button', { name: '느리게' }));
    fireEvent.click(tempo.getByRole('button', { name: '느리게' }));
    expect(tempo.getByRole('button', { name: /92 ?BPM.*추천 96/ })).toBeTruthy();
  });

  it('크게 보기: 세로로 든 폰에서는 돌려 그리고, 나와도 보던 패턴에 남는다', async () => {
    open('#/p/shuffle_ex02');
    fireEvent.click(screen.getByRole('button', { name: '크게 보기' }));
    expect(document.querySelector('.turned')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '다음 패턴' }));
    expect(window.location.hash).toBe('#/p/shuffle_ex03?view=wide');

    const popped = new Promise((resolve) =>
      window.addEventListener('popstate', resolve, { once: true }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '작게 보기' }));
      await popped;
    });
    expect(document.querySelector('.turned')).toBeNull();
    expect(window.location.hash).toBe('#/p/shuffle_ex03');
  });

  it('첫 패턴에서는 이전, 마지막 패턴에서는 다음을 누를 수 없다', () => {
    const first = open('#/p/shuffle_ex01');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '이전' }).disabled).toBe(true);
    first.unmount();
    open('#/p/shuffle_ex06');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '다음' }).disabled).toBe(true);
  });
});
