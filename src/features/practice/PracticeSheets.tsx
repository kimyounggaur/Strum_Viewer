import { BottomSheet } from '../../components/ui/BottomSheet';
import { Segmented } from '../../components/ui/Segmented';
import { SwitchRow } from '../../components/ui/SwitchRow';
import type { Mix } from '../../audio/timeline';
import type { Instrument, StrumPattern } from '../../data/strumTypes';
import { BPM_MAX, BPM_MIN, type Transport } from '../../hooks/useTransport';
import { cx } from '../../lib/cx';
import { SymbolGuide } from './SymbolGuide';

type SheetProps = {
  open: boolean;
  onClose: () => void;
  pattern: StrumPattern;
  transport: Transport;
};

const mixOptions: Array<{ value: Mix; label: string }> = [
  { value: 'both', label: '둘 다' },
  { value: 'strum', label: '스트럼만' },
  { value: 'click', label: '메트로놈만' },
];

const instrumentOptions: Array<{ value: Instrument; label: string }> = [
  { value: 'guitar', label: '기타' },
  { value: 'ukulele', label: '우쿨렐레' },
];

/** 자주 바꾸지 않는 설정. 한 번 고르면 다음 패턴에도 그대로 남는다. */
export function OptionsSheet({ open, onClose, pattern, transport }: SheetProps) {
  const { options, setOptions } = transport;
  const volume = Math.round(options.volume * 100);
  return (
    <BottomSheet open={open} title="연습 옵션" onClose={onClose}>
      <div className="divide-y divide-slate-200 border-t border-slate-200">
        <SwitchRow
          label="준비 박자"
          description="한 마디를 세고 시작해요"
          checked={options.countIn}
          onChange={(countIn) => setOptions({ countIn })}
        />
        {/* 구분선은 바깥 div에 긋는다. fieldset의 위 테두리에는 legend가 겹쳐 앉는다 */}
        <div className="py-4">
          <Segmented
            label="들리는 소리"
            showLabel
            options={mixOptions}
            value={options.mix}
            onChange={(mix) => setOptions({ mix })}
          />
        </div>
        <div className="py-4">
          <Segmented
            label="악기"
            showLabel
            options={instrumentOptions}
            value={options.instrument}
            onChange={(instrument) => setOptions({ instrument })}
          />
        </div>
        <label className="flex min-h-16 items-center gap-4 text-base font-bold">
          음량
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            aria-valuetext={`${volume}%`}
            onChange={(event) => setOptions({ volume: Number(event.target.value) / 100 })}
            className="h-11 min-w-0 flex-1 accent-brand"
          />
        </label>
        {pattern.rhythm ? (
          <div className="py-4">
            <h3 className="mb-2.5 text-base font-bold">기호 읽는 법</h3>
            <SymbolGuide rhythm={pattern.rhythm} className="!justify-start" />
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}

/** 빠르기를 크게 바꿀 때. 처음 배우는 패턴은 느리게 시작하도록 단계별 버튼을 둔다. */
export function TempoSheet({ open, onClose, pattern, transport }: SheetProps) {
  const { bpm, setBpm } = transport;
  const recommended = pattern.recommendedBpm.default;
  const presets = [
    { label: '아주 천천히', bpm: Math.round(recommended * 0.6) },
    { label: '천천히', bpm: Math.round(recommended * 0.8) },
    { label: '추천', bpm: recommended },
  ];
  return (
    <BottomSheet open={open} title="빠르기" onClose={onClose}>
      <p className="py-3 text-center" aria-live="polite">
        <span className="text-6xl font-extrabold tabular-nums">{bpm}</span>
        <span className="text-lg font-bold text-slate-600"> BPM</span>
      </p>
      <input
        type="range"
        min={BPM_MIN}
        max={BPM_MAX}
        value={bpm}
        aria-label="빠르기"
        aria-valuetext={`${bpm} BPM`}
        onChange={(event) => setBpm(Number(event.target.value))}
        className="h-12 w-full accent-brand"
      />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {presets.map((preset) => {
          const active = preset.bpm === bpm;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={active}
              onClick={() => setBpm(preset.bpm)}
              className={cx(
                'rounded-xl py-2.5 transition-colors',
                active ? 'bg-brand text-white' : 'bg-slate-100 text-ink hover:bg-slate-200',
              )}
            >
              <span className="block text-xl font-extrabold tabular-nums">{preset.bpm}</span>
              <span className={cx('block text-sm font-semibold', active ? '' : 'text-slate-600')}>
                {preset.label}
              </span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
