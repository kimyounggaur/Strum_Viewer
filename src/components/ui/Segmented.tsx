import { useId } from 'react';
import { cx } from '../../lib/cx';

type SegmentedProps<T extends string> = {
  label: string;
  /** 묶음 이름을 화면에도 보일지 */
  showLabel?: boolean;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  /** 회색 바탕 위에 놓이면 true (고르지 않은 칸을 흰색으로) */
  onCanvas?: boolean;
  className?: string;
};

/** 여러 개 중 하나 고르기. 실제 라디오 버튼이라 화살표 키로도 바뀐다. */
export function Segmented<T extends string>({
  label,
  showLabel = false,
  options,
  value,
  onChange,
  onCanvas = false,
  className,
}: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className={showLabel ? 'mb-2.5 text-base font-bold' : 'sr-only'}>{label}</legend>
      <div className="flex gap-1.5">
        {options.map((option) => (
          <label key={option.value} className="relative min-w-0 flex-1">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 cursor-pointer appearance-none rounded-xl"
            />
            <span
              className={cx(
                'pointer-events-none flex h-full min-h-12 items-center justify-center whitespace-nowrap rounded-xl px-3 text-[15px] font-bold transition-colors',
                'text-slate-700 peer-checked:bg-brand peer-checked:text-white',
                onCanvas ? 'bg-white' : 'bg-slate-100',
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
