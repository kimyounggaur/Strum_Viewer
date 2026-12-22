// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getPatternById } from '../data/patterns';
import { useTransport } from './useTransport';

const pattern = getPatternById('sixteen-beat-variation_ex04')!;
const other = getPatternById('shuffle_ex01')!;

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

describe('useTransport', () => {
  it('처음에는 추천 빠르기, 준비 박자와 반복이 켜져 있다', () => {
    const { result } = renderHook(() => useTransport(pattern));
    expect(result.current.bpm).toBe(82);
    expect(result.current.options).toMatchObject({ countIn: true, loop: true, mix: 'both' });
  });

  it('패턴마다 마지막 빠르기를 기억한다', () => {
    const first = renderHook(() => useTransport(pattern));
    act(() => first.result.current.setBpm(60));
    first.unmount();

    const again = renderHook(({ current }) => useTransport(current), {
      initialProps: { current: pattern },
    });
    expect(again.result.current.bpm).toBe(60);
    again.rerender({ current: other });
    expect(again.result.current.bpm).toBe(other.recommendedBpm.default);
    again.rerender({ current: pattern });
    expect(again.result.current.bpm).toBe(60);
  });

  it('추천 빠르기로 돌리면 기억을 지운다', () => {
    const { result } = renderHook(() => useTransport(pattern));
    act(() => result.current.setBpm(60));
    act(() => result.current.setBpm(82));
    expect(window.localStorage.getItem('strum-viewer:tempos')).toBe('{}');
  });

  it('사용자가 끈 준비 박자는 다음에도 꺼져 있다', () => {
    const first = renderHook(() => useTransport(pattern));
    act(() => first.result.current.setOptions({ countIn: false }));
    first.unmount();
    expect(renderHook(() => useTransport(pattern)).result.current.options.countIn).toBe(false);
  });

  it('망가진 저장값은 무시한다', () => {
    window.localStorage.setItem('strum-viewer:tempos', '{"sixteen-beat-variation_ex04":"빠름"}');
    window.localStorage.setItem('strum-viewer:transport-options', '[');
    const { result } = renderHook(() => useTransport(pattern));
    expect(result.current.bpm).toBe(82);
    expect(result.current.options.countIn).toBe(true);
  });
});
