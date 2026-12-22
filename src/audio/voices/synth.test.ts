import { describe, expect, it } from 'vitest';
import type { Stroke } from '../../data/strumTypes';
import { playStrum } from './synth';

/** 줄마다 소리가 멎는 시각만 기록하는 가짜 컨텍스트 */
function stopTimes(stroke: Stroke) {
  const stops: number[] = [];
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const node = () => ({
    frequency: param,
    gain: param,
    Q: param,
    connect: <T>(next: T) => next,
    start() {},
    stop: (time: number) => stops.push(time),
  });
  const context = { createOscillator: node, createGain: node, createBiquadFilter: node };
  playStrum(context as unknown as BaseAudioContext, 1, stroke, 'guitar', {} as AudioNode);
  return stops;
}

describe('스트럼 음색', () => {
  it('기타는 여섯 줄이 울린다', () => {
    expect(stopTimes({ step: 0, dir: 'down' })).toHaveLength(6);
  });

  it('스타카토는 보통 스트로크보다 훨씬 짧게 멎는다', () => {
    const last = (stroke: Stroke) => Math.max(...stopTimes(stroke)) - 1;
    expect(last({ step: 0, dir: 'down', staccato: true })).toBeLessThan(0.3);
    expect(last({ step: 0, dir: 'down' })).toBeGreaterThan(0.7);
  });

  it('치지 않는 자리는 소리가 없다', () => {
    expect(stopTimes({ step: 0, dir: 'up', tie: true })).toEqual([]);
  });
});
