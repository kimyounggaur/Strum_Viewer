import { useState } from 'react';
import { engine } from '../../audio/engineInstance';
import type { StrumPattern } from '../../data/strumTypes';
import { usePlayheadFrame } from '../../hooks/useTransportClock';
import { cellIndexAt, type StrokeCell } from '../../lib/strokeGrid';

/** 재생 중 지금 칸의 순번(-1 = 재생 전·준비 박자). 칸이 바뀔 때만 다시 그린다. */
export function useNowCell(pattern: StrumPattern, cells: StrokeCell[]): number {
  const [now, setNow] = useState(-1);
  usePlayheadFrame((position) => {
    const live = engine.patternId === pattern.id && position.started;
    setNow(live ? cellIndexAt(cells, position.progress) : -1);
  });
  return now;
}
