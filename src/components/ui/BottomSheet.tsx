import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './IconButton';

type BottomSheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * 아래에서 올라오는 시트. 브라우저 기본 <dialog>를 써서 포커스 가두기, Esc,
 * 안드로이드 뒤로가기로 닫기가 저절로 된다.
 */
export function BottomSheet({ open, title, onClose, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // 안쪽 내용은 자식 div가 덮고 있으므로 dialog 자신이 눌리면 바깥(어두운 배경)이다
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="sheet"
    >
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
        <div className="flex h-14 items-center justify-between">
          <h2 id={titleId} className="text-xl font-extrabold">
            {title}
          </h2>
          <IconButton label="닫기" onClick={onClose} className="-mr-3">
            <X className="h-6 w-6" aria-hidden="true" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
