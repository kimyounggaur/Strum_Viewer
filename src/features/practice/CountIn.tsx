import { engine } from '../../audio/engineInstance';
import type { StrumPattern } from '../../data/strumTypes';
import { useTransportSnapshot } from '../../hooks/useTransportClock';

/** 준비 박자 동안 화살표 위에 크게 뜨는 숫자. 멀리서도 언제 들어갈지 보인다. */
export function CountIn({ pattern }: { pattern: StrumPattern }) {
  const { countIn } = useTransportSnapshot();
  if (!countIn || engine.patternId !== pattern.id) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-white/85">
      <span
        key={countIn.beat}
        className="text-[clamp(72px,24vmin,160px)] font-black leading-none text-now"
        aria-hidden="true"
      >
        {countIn.beat}
      </span>
      <span role="status" className="sr-only">
        준비 박자
      </span>
    </div>
  );
}
