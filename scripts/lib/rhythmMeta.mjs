/**
 * 리듬 전사 데이터에서 패턴 메타데이터를 유도한다.
 * (prepareStrumAssets.mjs와 테스트가 공유하는 순수 함수)
 */

/** feelTiming + subdivision → 학생에게 보여줄 "세는 느낌" */
export function countingFeelOf(rhythm) {
  if (!rhythm) return null;
  switch (rhythm.feelTiming) {
    case 'swing':
      return 'swing';
    case 'triplet':
      return 'triplet';
    case 'compound':
      return 'compound';
    default:
      return rhythm.subdivision >= 4 ? 'straight-16' : 'straight-8';
  }
}

/** 8분음표 하나가 차지하는 칸 수. 이보다 잘게 쪼갠 스트로크가 16분음표다. */
function eighthCells(rhythm) {
  const inThree = rhythm.feelTiming === 'triplet' || rhythm.feelTiming === 'compound';
  return rhythm.subdivision / (inThree ? 3 : 2);
}

/**
 * 난이도 자동 점수 (0~1). 수동 태깅 전 임시값이자, 수동값이 없는 신규 패턴의 기본값.
 *   sixteenth  16분음표 자리에 있는 스트로크 비율 (손이 빨라지는 정도)
 *   syncopated 박 첫머리를 비우거나 업으로 치는 박의 비율. 느린 리듬에서는 덜 어렵다
 *   up         업스트로크 비율
 *   density    박당 스트로크 수 (4개 = 1)
 */
export function difficultyScore(rhythm, beatsPerBar) {
  const strokes = (rhythm.strokes ?? []).filter((stroke) => !stroke.tie);
  if (strokes.length === 0) return 0;
  const beats = beatsPerBar * Math.max(1, Math.round(rhythm.bars ?? 1));
  const eighth = eighthCells(rhythm);
  const perBeat = strokes.length / beats;

  const share = (test) => strokes.filter(test).length / strokes.length;
  const sixteenth = share((stroke) => stroke.step % eighth !== 0);
  const up = share((stroke) => stroke.dir === 'up');
  let oddBeats = 0;
  for (let beat = 0; beat < beats; beat += 1) {
    const head = strokes.find((stroke) => stroke.step === beat * rhythm.subdivision);
    if (!head || head.dir === 'up') oddBeats += 1;
  }
  const syncopated = (oddBeats / beats) * Math.min(1, perBeat / 2);

  return 0.35 * sixteenth + 0.35 * syncopated + 0.2 * up + 0.1 * Math.min(1, perBeat / 4);
}

export function difficultyFromScore(score) {
  if (score < 0.13) return 'beginner';
  if (score < 0.36) return 'intermediate';
  return 'advanced';
}

/** rhythms.source.json의 confidence 표기를 앱용 값으로 정규화 */
export function normalizeConfidence(raw) {
  const value = String(raw ?? '');
  return {
    confidence: value.startsWith('verified') ? 'verified' : 'approx',
    source: value.endsWith('remote') ? 'remote' : 'local',
  };
}
