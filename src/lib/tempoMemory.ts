/** 패턴마다 마지막으로 연습한 빠르기. 다음에 열면 그 빠르기에서 이어서 연습한다. */
const storageKey = 'strum-viewer:tempos';

function readAll(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0,
      ),
    );
  } catch {
    return {};
  }
}

export function rememberedTempo(patternId: string): number | null {
  return readAll()[patternId] ?? null;
}

/** 추천 빠르기로 돌아오면 기억을 지운다(null). */
export function rememberTempo(patternId: string, bpm: number | null): void {
  const all = readAll();
  if (bpm === null) delete all[patternId];
  else all[patternId] = bpm;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(all));
  } catch {
    // 저장소를 못 쓰는 환경(사생활 보호 모드 등)
  }
}
