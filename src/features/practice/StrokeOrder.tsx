import type { Stroke, StrumRhythm } from '../../data/strumTypes';
import { formatBeatLabels } from '../../lib/rhythm';

function strokeName(stroke: Stroke): string {
  if (stroke.tie) return '치지 않기';
  const name = { down: '내려치기', up: '올려치기', mute: '뮤트', rest: '쉼' }[stroke.dir];
  if (stroke.accent) return `${name} 세게`;
  return stroke.staccato ? `${name} 짧게` : name;
}

/** 스크린리더용: 화살표를 순서대로 읽어 준다. 화면에는 보이지 않는다. */
export function StrokeOrder({ rhythm }: { rhythm: StrumRhythm }) {
  const labels = formatBeatLabels(rhythm);
  const text = rhythm.strokes
    .map((stroke) => {
      const beat = Math.floor(stroke.step / rhythm.subdivision) * rhythm.subdivision;
      const place = stroke.step === beat ? `${labels[beat]}박` : '';
      return [place, strokeName(stroke)].filter(Boolean).join(' ');
    })
    .join(', ');
  return <p className="sr-only">치는 순서: {text}</p>;
}
