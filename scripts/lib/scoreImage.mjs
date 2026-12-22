/**
 * 악보 이미지 만들기 (선화 전용).
 * 폭 1000px 미만인 원본(12/8·6/8)은 화면에서 키우면 흐려지므로, 4배로 확대한 뒤
 * 명암을 세워 선을 또렷하게 만든다. 내용은 바꾸지 않는다.
 */
const LOW_RES_WIDTH = 1000;
const UPSCALE = 4;
/** V 획 두께 ÷ V 폭 (고해상도 원본에서 잰 값) */
const UP_STROKE_WEIGHT = 0.16;
/** 흑백 선화는 회색 8단계면 충분하다. 단계가 적을수록 무손실 WebP가 작아진다. */
const GREY_LEVELS = 8;

const rawInput = ({ data, width, height }) => [data, { raw: { width, height, channels: 1 } }];

async function toRaw(pipeline) {
  const { data, info } = await pipeline
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * 원본을 읽어 또렷한 회색조 픽셀로 준비한다.
 * @param symbols readSymbols의 결과. 저해상도 원본의 V 획을 다듬는 데 쓴다.
 */
export async function loadScore(sharp, file, symbols) {
  const { width } = await sharp(file).metadata();
  const flat = sharp(file).flatten({ background: '#ffffff' }).greyscale();
  if (width >= LOW_RES_WIDTH) return toRaw(flat);
  const enlarged = await toRaw(flat.resize({ width: width * UPSCALE, kernel: 'lanczos3' }));
  const score = await toRaw(
    sharp(...rawInput(enlarged))
      .blur(1)
      .linear(3.4, -370),
  );
  if (symbols) redrawUpStrokes(score, symbols);
  return score;
}

/** 점에서 선분까지의 거리 */
function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/**
 * 가늘고 비스듬한 V 획은 확대하면 계단처럼 울퉁불퉁해진다.
 * 찾아낸 V마다 같은 자리에 같은 크기로 곧게 다시 긋는다.
 */
function redrawUpStrokes({ data, width, height }, symbols) {
  for (const symbol of [...symbols.strokes, ...symbols.stray]) {
    if (symbol.dir !== 'up') continue;
    const x0 = (symbol.x - symbol.width / 2) * width;
    const x1 = (symbol.x + symbol.width / 2) * width;
    const y0 = symbol.top * height;
    const y1 = symbol.bottom * height;
    const half = ((x1 - x0) * UP_STROKE_WEIGHT) / 2;
    const tipX = (x0 + x1) / 2;
    const tipY = y1 - half;
    for (
      let y = Math.max(0, Math.floor(y0) - UPSCALE);
      y < Math.min(height, y1 + UPSCALE);
      y += 1
    ) {
      for (
        let x = Math.max(0, Math.floor(x0) - UPSCALE);
        x < Math.min(width, x1 + UPSCALE);
        x += 1
      ) {
        const distance = Math.min(
          distanceToSegment(x + 0.5, y + 0.5, x0 + half, y0 + half, tipX, tipY),
          distanceToSegment(x + 0.5, y + 0.5, x1 - half, y0 + half, tipX, tipY),
        );
        data[y * width + x] = Math.max(0, Math.min(255, Math.round(128 + (distance - half) * 255)));
      }
    }
  }
}

/**
 * 악보의 일부(0..1 좌표)를 잘라 WebP로 저장한다.
 * @returns {Promise<{ width: number, height: number }>} 저장된 크기
 */
export async function writeScoreImage(sharp, score, output, region, maxWidth) {
  const left = Math.floor(region.left * score.width);
  const top = Math.floor(region.top * score.height);
  const resized = await toRaw(
    sharp(...rawInput(score))
      .extract({
        left,
        top,
        width: Math.min(score.width, Math.ceil(region.right * score.width)) - left,
        height: Math.min(score.height, Math.ceil(region.bottom * score.height)) - top,
      })
      .resize({ width: maxWidth, withoutEnlargement: true, kernel: 'lanczos3' }),
  );
  const step = 255 / (GREY_LEVELS - 1);
  for (let i = 0; i < resized.data.length; i += 1) {
    resized.data[i] = Math.round(Math.round(resized.data[i] / step) * step);
  }
  await sharp(...rawInput(resized))
    .webp({ lossless: true, effort: 4 })
    .toFile(output);
  return { width: resized.width, height: resized.height };
}
