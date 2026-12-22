import { readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import rhythmSource from '../rhythms.source.json';
import { extractExerciseNo } from './png.mjs';
import { cropFor, matchRhythm, readInk, readSymbols } from './scoreLayout.mjs';

/**
 * 악보 = 정답. 원본 PNG에 인쇄된 ⊓·V·>·점을 읽어 재생 데이터(rhythms.source.json)와 비교한다.
 * 화면의 화살표와 소리가 악보와 어긋나면 여기서 실패한다.
 */
const root = path.resolve(import.meta.dirname, '../..');
const scores = categories.flatMap((category) => {
  const folder = path.join(root, '스트럼 Source', category.folder);
  return readdirSync(folder)
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .map((name) => {
      const id = `${category.id}_ex${String(extractExerciseNo(name)).padStart(2, '0')}`;
      return { id, file: path.join(folder, name), beats: category.grid.beatsPerBar };
    });
});

type Rhythm = (typeof rhythmSource)[number];
const rhythmOf = (id: string) => rhythmSource.find((entry) => entry.id === id)!;

async function read(id: string) {
  const score = scores.find((entry) => entry.id === id)!;
  const image = await readInk(sharp, score.file);
  const symbols = readSymbols(image)!;
  return { image, symbols, beats: score.beats };
}

describe('악보와 재생 데이터 대조', () => {
  it('원본 악보 76장', () => {
    expect(scores).toHaveLength(76);
  });

  it.concurrent.each(scores.map((score) => score.id))('%s', { timeout: 20_000 }, async (id) => {
    const { image, symbols, beats } = await read(id);
    const match = matchRhythm(symbols, rhythmOf(id), beats);
    expect(match.issues).toEqual([]);

    // 연습용으로 자른 영역 안에 모든 기호가 들어 있다
    const crop = cropFor(image, symbols, match);
    for (const symbol of symbols.strokes) {
      expect(symbol.x - symbol.width / 2).toBeGreaterThan(crop.left);
      expect(symbol.x + symbol.width / 2).toBeLessThan(crop.right);
      expect(symbol.bottom).toBeLessThan(crop.bottom);
    }
  });
});

describe('어긋난 데이터를 잡아낸다', () => {
  const broken = (id: string, change: (strokes: Rhythm['strokes']) => Rhythm['strokes']) => ({
    ...rhythmOf(id),
    strokes: change(rhythmOf(id).strokes.map((stroke) => ({ ...stroke }))),
  });

  it.each([
    ['방향', (strokes: Rhythm['strokes']) => strokes.with(1, { ...strokes[1], dir: 'up' })],
    ['개수', (strokes: Rhythm['strokes']) => strokes.slice(0, -1)],
    ['타이밍', (strokes: Rhythm['strokes']) => strokes.with(1, { ...strokes[1], step: 3 })],
    ['악센트', (strokes: Rhythm['strokes']) => strokes.with(1, { ...strokes[1], accent: true })],
    [
      '스타카토',
      (strokes: Rhythm['strokes']) => strokes.with(1, { ...strokes[1], staccato: true }),
    ],
  ])('%s', { timeout: 20_000 }, async (_name, change) => {
    const { symbols, beats } = await read('sixteen-beat-variation_ex04');
    const issues = matchRhythm(
      symbols,
      broken('sixteen-beat-variation_ex04', change),
      beats,
    ).issues;
    expect(issues.length).toBeGreaterThan(0);
  });

  it('옆 예제가 잘려 들어온 줄은 스트로크로 세지 않고 잘라 낸다', { timeout: 20_000 }, async () => {
    const { image, symbols, beats } = await read('three-four_ex01');
    expect(symbols.strokes.map((stroke) => stroke.dir)).toEqual(Array(6).fill('down'));
    expect(symbols.stray).toHaveLength(6);
    const crop = cropFor(image, symbols, matchRhythm(symbols, rhythmOf('three-four_ex01'), beats));
    expect(crop.cleanBottom).toBeLessThan(Math.min(...symbols.stray.map((stroke) => stroke.top)));
  });
});
