/**
 * 악보 PNG 읽기.
 *
 * 스트로크 기호(⊓ 다운, V 업)와 악센트(>)·스타카토(점)를 이미지에서 찾아
 *  1. 기호마다 가로 위치를 잰다        → 재생선·화살표를 악보와 정확히 맞춘다
 *  2. 연습 화면에 보일 영역을 정한다    → 박자표·도돌이표·옆 예제가 잘려 들어온 줄을 뺀다
 *  3. 리듬 데이터와 비교한다            → 개수·방향·타이밍·악센트·스타카토가 다르면 알려준다
 *
 * 좌표는 모두 원본 이미지 기준 0..1. 이 교재(한 줄 악보 + 위쪽 기호) 형식을 전제로 한다.
 */

/** 첫 기호 중심에서 음표 머리(왼쪽 아래로 뻗은 빗금) 끝까지의 거리 + 여백 */
const LEFT_MARGIN = 0.0415;
const RIGHT_MARGIN = 0.003;
const VERTICAL_MARGIN = 0.025;
/** 같은 줄로 볼 기호 높이 차이. 더 아래에 있으면 옆 예제가 잘려 들어온 줄이다. */
const ROW_TOLERANCE = 0.12;

/**
 * 이미지를 흑백 잉크 지도로 바꾼다. 저해상도 이미지는 확대한 뒤 이진화해야
 * 가는 V 획이 끊기지 않는다.
 */
export async function readInk(sharp, file) {
  const { width } = await sharp(file).metadata();
  const scale = width < 1000 ? 6 : width < 1500 ? 3 : 1;
  const threshold = width < 1000 ? 175 : 160;
  const { data, info } = await sharp(file)
    .flatten({ background: '#ffffff' })
    .greyscale()
    .resize({ width: width * scale, kernel: 'cubic' })
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ink = new Uint8Array(info.width * info.height);
  for (let i = 0; i < ink.length; i += 1) {
    ink[i] = data[i * info.channels] < threshold ? 1 : 0;
  }
  return { ink, width: info.width, height: info.height };
}

/** 이어진 잉크 덩어리(8방향). 가로 구간(run) 단위로 합친다. */
function findBlobs({ ink, width, height }) {
  const runs = [];
  const parent = [];
  const find = (index) => {
    let i = index;
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };

  let previousStart = 0;
  let previousEnd = 0;
  for (let y = 0; y < height; y += 1) {
    const rowStart = runs.length;
    const offset = y * width;
    let x = 0;
    while (x < width) {
      while (x < width && !ink[offset + x]) x += 1;
      if (x >= width) break;
      const from = x;
      while (x < width && ink[offset + x]) x += 1;
      parent.push(runs.length);
      runs.push({ y, from, to: x });
    }
    let p = previousStart;
    for (let i = rowStart; i < runs.length; i += 1) {
      const run = runs[i];
      while (p < previousEnd && runs[p].to < run.from) p += 1;
      for (let q = p; q < previousEnd && runs[q].from <= run.to; q += 1) {
        parent[find(q)] = find(i);
      }
    }
    previousStart = rowStart;
    previousEnd = runs.length;
  }

  const blobs = new Map();
  runs.forEach((run, index) => {
    const root = find(index);
    let blob = blobs.get(root);
    if (!blob) {
      blob = { x0: run.from, x1: run.to, y0: run.y, y1: run.y + 1, runs: [] };
      blobs.set(root, blob);
    }
    blob.x0 = Math.min(blob.x0, run.from);
    blob.x1 = Math.max(blob.x1, run.to);
    blob.y1 = Math.max(blob.y1, run.y + 1);
    blob.runs.push(run);
  });
  return [...blobs.values()];
}

/** 덩어리의 외곽 상자 안, 비율로 지정한 구역의 잉크 비율 */
function density(blob, left, top, right, bottom) {
  const w = blob.x1 - blob.x0;
  const h = blob.y1 - blob.y0;
  const x0 = blob.x0 + Math.floor(w * left);
  const x1 = Math.max(x0 + 1, blob.x0 + Math.round(w * right));
  const y0 = blob.y0 + Math.floor(h * top);
  const y1 = Math.max(y0 + 1, blob.y0 + Math.round(h * bottom));
  let sum = 0;
  for (const run of blob.runs) {
    if (run.y < y0 || run.y >= y1) continue;
    sum += Math.max(0, Math.min(run.to, x1) - Math.max(run.from, x0));
  }
  return sum / ((x1 - x0) * (y1 - y0));
}

/** ⊓ = 위가 꽉 차고 아래는 양 끝만, V = 위는 양 끝만 아래는 가운데만 */
function strokeKind(blob) {
  const aspect = (blob.x1 - blob.x0) / (blob.y1 - blob.y0);
  if (
    aspect > 0.7 &&
    aspect < 1.5 &&
    density(blob, 0, 0.08, 1, 0.3) > 0.8 &&
    density(blob, 0.33, 0.55, 0.67, 0.8) < 0.12 &&
    density(blob, 0, 0.55, 0.3, 0.8) > 0.15 &&
    density(blob, 0.7, 0.55, 1, 0.8) > 0.15
  ) {
    return 'down';
  }
  if (
    aspect > 0.3 &&
    aspect < 0.85 &&
    density(blob, 0.33, 0, 0.67, 0.25) < 0.15 &&
    density(blob, 0.33, 0.8, 0.67, 1) > 0.35 &&
    density(blob, 0, 0.8, 0.2, 1) < 0.2 &&
    density(blob, 0.8, 0.8, 1, 1) < 0.2
  ) {
    return 'up';
  }
  return null;
}

/** 악보에 인쇄된 기호를 읽는다. 스트로크 기호가 하나도 없으면 null. */
export function readSymbols(image) {
  const { width, height } = image;
  const blobs = findBlobs(image);
  const small = blobs.filter((blob) => {
    const w = (blob.x1 - blob.x0) / width;
    const h = (blob.y1 - blob.y0) / height;
    return w >= 0.008 && w <= 0.06 && h >= 0.04 && h <= 0.45;
  });
  const describe = (blob) => ({
    x: (blob.x0 + blob.x1) / 2 / width,
    width: (blob.x1 - blob.x0) / width,
    top: blob.y0 / height,
    bottom: blob.y1 / height,
  });

  const found = [];
  const others = [];
  for (const blob of small) {
    const dir = strokeKind(blob);
    if (dir) found.push({ dir, ...describe(blob) });
    else others.push(describe(blob));
  }
  if (found.length === 0) return null;

  const rowTop = Math.min(...found.map((symbol) => symbol.top));
  const byX = (a, b) => a.x - b.x;
  const strokes = found.filter((symbol) => symbol.top - rowTop < ROW_TOLERANCE).sort(byX);
  const stray = found.filter((symbol) => symbol.top - rowTop >= ROW_TOLERANCE).sort(byX);

  // 악센트(>)는 기호 줄보다 위에 있는 작은 덩어리. 음표 머리 위에 찍혀 기호보다 조금 왼쪽이다.
  const accents = others
    .filter((blob) => blob.bottom <= rowTop + 0.03 && blob.width > 0.015 && blob.width < 0.045)
    .sort(byX)
    .map((blob) => nearestIndex(strokes, blob.x + 0.02));

  // 스타카토는 기호 위에 찍힌 작고 네모난 점
  const staccatos = blobs
    .filter((blob) => {
      const w = blob.x1 - blob.x0;
      const h = blob.y1 - blob.y0;
      return (
        w / width > 0.004 &&
        w / width < 0.014 &&
        w / h > 0.7 &&
        w / h < 1.4 &&
        blob.y1 / height <= rowTop
      );
    })
    .map(describe)
    .sort(byX)
    .map((blob) => nearestIndex(strokes, blob.x));

  return { strokes, stray, accents: [...new Set(accents)], staccatos: [...new Set(staccatos)] };
}

function nearestIndex(strokes, x) {
  let best = 0;
  strokes.forEach((stroke, index) => {
    if (Math.abs(stroke.x - x) < Math.abs(strokes[best].x - x)) best = index;
  });
  return best;
}

/** 악보 위 칸 위치. 셔플은 점8분+16분으로 인쇄되므로 뒤 음이 박의 3/4 지점에 있다. */
function printedStep(step, rhythm) {
  if (rhythm.feelTiming === 'swing' && step % 2 === 1) return step + 0.5;
  return step;
}

/**
 * 기호 위치를 리듬 데이터에 맞춰 본다.
 * @returns {{ issues: string[], startX: number, endX: number }} startX = 첫 칸, endX = 루프 끝
 */
export function matchRhythm(symbols, rhythm, beatsPerBar) {
  const { strokes, accents, staccatos } = symbols;
  const issues = [];
  const arrow = (dir) => (dir === 'down' ? '↓' : dir === 'up' ? '↑' : '·');
  const line = (list) => list.map((stroke) => arrow(stroke.dir)).join('');

  if (strokes.length !== rhythm.strokes.length || line(strokes) !== line(rhythm.strokes)) {
    issues.push(`스트로크가 다릅니다. 악보 ${line(strokes)} / 데이터 ${line(rhythm.strokes)}`);
    return { issues, startX: strokes[0].x, endX: Math.min(0.96, strokes.at(-1).x + 0.05) };
  }

  for (const [name, key, printed] of [
    ['악센트', 'accent', accents],
    ['스타카토', 'staccato', staccatos],
  ]) {
    const inData = rhythm.strokes.flatMap((stroke, index) => (stroke[key] ? [index] : []));
    if (inData.join() !== printed.join()) {
      issues.push(`${name}가 다릅니다. 악보 [${printed}] / 데이터 [${inData}]`);
    }
  }

  // 마디마다 첫 스트로크를 기준점으로, 칸 폭은 전체에서 하나로 맞춘다(최소제곱).
  const cellsPerBar = beatsPerBar * rhythm.subdivision;
  const anchors = new Map();
  let numerator = 0;
  let denominator = 0;
  const points = rhythm.strokes.map((stroke, index) => {
    const bar = Math.floor(stroke.step / cellsPerBar);
    const step = printedStep(stroke.step, rhythm);
    if (!anchors.has(bar)) anchors.set(bar, { step, x: strokes[index].x });
    const anchor = anchors.get(bar);
    const dStep = step - anchor.step;
    const dx = strokes[index].x - anchor.x;
    numerator += dStep * dx;
    denominator += dStep * dStep;
    return { step: stroke.step, dStep, dx };
  });
  const cell = denominator > 0 ? numerator / denominator : 0.045;
  for (const point of points) {
    if (Math.abs(point.dx / cell - point.dStep) >= 0.5) {
      issues.push(`${point.step}번 칸 스트로크의 위치가 악보와 다릅니다`);
    }
  }

  const first = anchors.get(0) ?? [...anchors.values()][0];
  const lastBar = Math.max(...anchors.keys());
  const last = anchors.get(lastBar);
  return {
    issues,
    startX: first.x - first.step * cell,
    endX: last.x + ((lastBar + 1) * cellsPerBar - last.step) * cell,
  };
}

/** 연습 화면에 보일 영역: 첫 음표부터 루프 끝까지, 잉크가 있는 높이만. */
export function cropFor(image, symbols, { startX, endX }) {
  const { ink, width, height } = image;
  const lastEdge = symbols.strokes.at(-1).x + symbols.strokes.at(-1).width / 2 + 0.004;
  const left = Math.max(0, startX - LEFT_MARGIN);
  const right = Math.min(1, Math.max(endX - RIGHT_MARGIN, lastEdge));

  const limit = symbols.stray.length
    ? Math.floor((Math.min(...symbols.stray.map((symbol) => symbol.top)) - 0.01) * height)
    : height;
  const x0 = Math.floor(left * width);
  const x1 = Math.ceil(right * width);
  const hasInk = (y) => {
    for (let x = x0; x < x1; x += 1) if (ink[y * width + x]) return true;
    return false;
  };
  let first = 0;
  while (first < limit && !hasInk(first)) first += 1;
  let last = limit - 1;
  while (last > first && !hasInk(last)) last -= 1;

  return {
    left,
    right,
    top: Math.max(0, first / height - VERTICAL_MARGIN),
    bottom: Math.min(limit / height, (last + 1) / height + VERTICAL_MARGIN),
    /** 옆 예제 줄이 잘려 들어온 경우 그 위까지만 쓴다(썸네일용) */
    cleanBottom: limit / height,
  };
}
