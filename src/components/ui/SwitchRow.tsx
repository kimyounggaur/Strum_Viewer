import { cx } from '../../lib/cx';

type SwitchRowProps = {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function SwitchRow({ label, description, checked, onChange }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-16 w-full items-center justify-between gap-4 text-left"
    >
      <span>
        <span className="block text-base font-bold">{label}</span>
        <span className="mt-0.5 block text-sm text-slate-600">{description}</span>
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'relative h-8 w-[52px] shrink-0 rounded-full transition-colors',
          checked ? 'bg-brand' : 'bg-slate-400',
        )}
      >
        <span
          className={cx(
            'absolute left-[3px] top-[3px] h-[26px] w-[26px] rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
