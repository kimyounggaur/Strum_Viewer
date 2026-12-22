/**
 * "이어서 연습" ▶처럼, 화면을 열자마자 재생까지 이어지는 요청.
 * 연습 화면이 뜬 뒤 엔진에 패턴이 올라가야 재생할 수 있어 잠시 맡겨 둔다.
 */
let requested: string | null = null;

export function requestAutoPlay(patternId: string): void {
  requested = patternId;
}

export function isAutoPlayRequested(patternId: string): boolean {
  return requested === patternId;
}

export function clearAutoPlay(): void {
  requested = null;
}
