import { useState } from 'react';
import type { ScoreImage, StrumPattern } from '../../data/strumTypes';
import { exTitle } from '../../data/labels';
import { cx } from '../../lib/cx';

const PLACEHOLDER = '/strums/placeholders/pattern-placeholder.svg';

type ScoreSheetProps = {
  pattern: StrumPattern;
  image: ScoreImage;
  /** 화면을 열자마자 보이는 악보면 true */
  eager?: boolean;
  /** 옆에 이름이 이미 있어 따로 읽어 줄 필요가 없으면 true */
  decorative?: boolean;
  className?: string;
};

/** 악보 이미지. 크기를 미리 알려 불러오는 동안 화면이 밀리지 않는다. */
export function ScoreSheet({ pattern, image, eager, decorative, className }: ScoreSheetProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <img
      key={image.src}
      src={failedSrc === image.src ? PLACEHOLDER : image.src}
      alt={decorative ? '' : `${exTitle(pattern)} 악보`}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(image.src)}
      className={cx('block h-auto w-full select-none', className)}
    />
  );
}
