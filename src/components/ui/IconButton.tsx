import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
};

/** 글자 없는 버튼. 손가락으로 누르기 쉽게 48px, 이름은 스크린리더와 마우스 툴팁으로 알린다. */
export function IconButton({ label, children, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors',
        'enabled:hover:bg-slate-900/5 disabled:opacity-35',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
