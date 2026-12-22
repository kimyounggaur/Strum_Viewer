import type { AnchorHTMLAttributes, MouseEvent } from 'react';

type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> & {
  /** '#/p/…' 형태의 해시 주소 */
  to: string;
  onNavigate: () => void;
};

/**
 * 앱 안 이동 링크. 진짜 <a>라서 길게 누르기·새 탭으로 열기가 되고,
 * 보통 클릭은 앱 라우터로 보내 뒤로가기 기록을 맞춘다.
 */
export function AppLink({ to, onNavigate, ...rest }: AppLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const plain =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (!plain || event.defaultPrevented) return;
    event.preventDefault();
    onNavigate();
  }
  return <a href={to} onClick={handleClick} {...rest} />;
}
