/**
 * "크게 보기"용 전체화면. 되는 만큼만 한다.
 *   안드로이드: 전체화면 + 가로로 고정   태블릿·데스크톱: 전체화면
 *   아이폰: 둘 다 지원하지 않으므로 CSS로 90도 돌려 그린 화면(.turned)이 대신한다
 */
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>;
};

/** 버튼을 누른 순간(사용자 동작 안)에 불러야 한다. */
export async function enterFullscreen(): Promise<void> {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await (screen.orientation as LockableOrientation).lock?.('landscape');
  } catch {
    // 거절되거나 지원하지 않는 기기
  }
}

export function exitFullscreen(): void {
  if (!document.fullscreenElement) return;
  try {
    screen.orientation.unlock();
  } catch {
    // 지원하지 않는 기기
  }
  void document.exitFullscreen().catch(() => {});
}
