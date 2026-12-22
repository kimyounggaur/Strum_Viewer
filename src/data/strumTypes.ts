export type StrumCategoryId =
  | 'sixteen-beat-variation'
  | 'three-four'
  | 'twelve-eight'
  | 'six-eight'
  | 'shuffle'
  | 'slow-gogo'
  | 'slow-rock'
  | 'calypso'
  | 'country';

export type TimeSignature = '4/4' | '3/4' | '12/8' | '6/8';

/**
 * 학생이 "어떻게 세는지" (리듬 느낌). 장르(슬로우·라틴 등)는 tags로 분리했다.
 * 패턴별 값은 리듬 데이터(feelTiming + subdivision)에서 유도한다.
 */
export type CountingFeel = 'straight-8' | 'straight-16' | 'swing' | 'triplet' | 'compound';

export type FeelTiming = 'straight' | 'swing' | 'triplet' | 'compound';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type BpmRange = {
  min: number;
  max: number;
  default: number;
};

/** src/data/categories.json 한 항목 (스크립트와 앱이 같이 읽는 원본) */
export type StrumCategory = {
  id: StrumCategoryId;
  /** `스트럼 Source/` 아래 원본 폴더명 */
  folder: string;
  labelKo: string;
  labelEn: string;
  shortLabel: string;
  description: string;
  timeSignature: TimeSignature;
  /** 카테고리 대표 느낌 (패턴별 값은 리듬에서 유도) */
  countingFeel: CountingFeel;
  tags: string[];
  /** 홈 타일의 박자표 배지 색 */
  tile: { background: string; text: string };
  recommendedBpm: BpmRange;
  grid: { beatsPerBar: number; pulseNote: 'quarter' | 'dotted-quarter' };
  /** 있으면 asset 스크립트가 개수 불일치를 경고한다 */
  expectedCount?: number;
};

export type StrokeDir = 'down' | 'up' | 'rest' | 'mute';

export type Stroke = {
  step: number;
  dir: StrokeDir;
  accent?: boolean;
  /** 짧게 끊어 치기 (악보에서 기호 위의 점) */
  staccato?: boolean;
  tie?: boolean;
  durationSteps?: number;
};

export type StrumRhythm = {
  timeSignature: [number, number];
  pulseNote: 'quarter' | 'dotted-quarter';
  beatsPerBar: number;
  subdivision: number;
  bars: number;
  feelTiming: FeelTiming;
  swing?: number;
  strokes: Stroke[];
  imageLeftPad?: number;
  imageRightPad?: number;
  /** 'approx' = 악보와 다를 수 있는 근사 전사 (연습 화면에 안내) */
  confidence?: 'verified' | 'approx';
  source?: 'local' | 'remote';
  /** 전사자 메모 (개발용, 화면에 표시하지 않음) */
  note?: string;
};

export type ScoreImage = { src: string; width: number; height: number };

/**
 * 연습 화면용 악보: 리듬 구간만 잘라 낸 이미지와, 악보에서 직접 잰 기호 위치.
 * x는 모두 이 이미지 폭 기준 0..1.
 */
export type ScoreLayout = ScoreImage & {
  /** rhythm.strokes와 같은 순서의 기호 중심. 악보와 데이터 개수가 다르면 빈 배열 */
  strokeX: number[];
  /** 첫 칸 */
  startX: number;
  /** 루프 끝 = 다음 바퀴 첫 칸 자리 */
  endX: number;
  /** 목록용 악보(한 줄 전체)에서 이 구간이 차지하는 [왼쪽, 오른쪽] */
  region: [number, number];
};

/** prepareStrumAssets.mjs가 생성하는 매니페스트 항목 */
export type StrumPatternManifest = {
  id: string;
  categoryId: StrumCategoryId;
  /** 영문 제목 'Slow Rock Ex-1' (접근성 라벨 등) */
  title: string;
  /** 한글 제목 '슬로우 락 Ex01' (화면 표시) */
  titleKo: string;
  exerciseNo: number;
  displayNo: string;
  originalFileName: string;
  /** 원본 PNG */
  imageSrc: string;
  width: number;
  height: number;
  /** 목록용 악보 (이미지 가공을 건너뛰면 원본) */
  thumb: ScoreImage;
  /** 연습 화면용 악보. 기호를 읽지 못한 악보에는 없다 */
  score?: ScoreLayout;
  timeSignature: TimeSignature;
  countingFeel: CountingFeel;
  difficulty: Difficulty;
  /** manual = patterns.overrides.json 수동 태그, auto = 리듬 복잡도 자동 추정 */
  difficultySource: 'manual' | 'auto';
  recommendedBpm: BpmRange;
  tags: string[];
  /** 학생에게 보여줄 메모 (patterns.overrides.json) */
  notes?: string;
};

export type StrumPattern = StrumPatternManifest & {
  rhythm?: StrumRhythm;
};

export type SortMode = 'exercise' | 'difficulty';

/** 목록 화면이 보여줄 묶음 */
export type ListId = StrumCategoryId | 'all' | 'favorites' | 'recent';

export type Instrument = 'guitar' | 'ukulele';
