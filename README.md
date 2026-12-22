# Lesson Designer Strum Viewer

기타·우쿨렐레 학습자가 폰으로 혼자 스트럼 패턴을 연습하는 웹앱입니다. 악보를 화살표로 풀어 보여 주고, 소리에 맞춰 지금 칠 곳을 짚어 줍니다. 서버 없이 정적 파일만으로 동작합니다(React SPA).

## 실행

```bash
npm install
npm run dev       # 개발
npm run build     # 배포용 빌드
npm run check     # typecheck + lint + format:check + test
```

`dev`와 `build` 앞에 데이터 준비(`npm run prepare:data`)가 자동으로 실행됩니다. `public/strums/`는 생성물이라 git에 올리지 않습니다.

## 화면

| 주소                                         | 화면                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| `#/`                                         | 홈: 이어서 연습 → 리듬 고르기                                            |
| `#/c/<리듬 id>`                              | 리듬별 목록 (`?sort=difficulty` 쉬운 것부터, `?fav=1` 즐겨찾기만)        |
| `#/c/all`, `#/c/favorites`, `#/c/recent`     | 전체·찾기(`?q=`), 즐겨찾기, 최근 연습                                    |
| `#/p/<패턴 id>`                              | 연습 화면 (`?view=wide` 크게 보기)                                       |

화면 설계에서 지키는 것:

- **연습 화면은 스크롤 없이 한 화면**에 들어갑니다. 폰 세로는 악보 아래 화살표 두세 줄, 가로는 악보 기호 바로 아래 화살표 한 줄입니다.
- **주황색은 "지금 치는 곳"** 한 가지 뜻으로만 씁니다. 초록색은 내려치기와 앱의 기본색입니다.
- 줄은 박 경계에서만 나눕니다(`src/lib/strokeGrid.ts`의 `beatsPerRow`).
- 누르는 곳은 44px 이상, 글자는 13px 이상입니다.

## 폴더 구조

```txt
스트럼 Source/                  # 악보 PNG 원본 (수정 금지)
public/strums/                 # 생성물 (git 제외)
scripts/prepareStrumAssets.mjs # 악보 → 이미지·기호 위치·매니페스트
scripts/buildRhythms.mjs       # rhythms.source.json → strumRhythms.generated.ts
scripts/rhythms.source.json    # 리듬(스트로크) 전사 원본
scripts/lib/scoreLayout.mjs    # 악보에서 ⊓·V·>·점을 읽어 위치를 재고 전사와 비교
scripts/lib/scoreImage.mjs     # 목록용·연습용 악보 이미지 만들기
src/app/                       # 라우팅, 화면 전환
src/audio/                     # Web Audio 엔진(예약 재생), voices/ 음색
src/components/ui/             # 버튼·시트·스위치 등 공용 조각
src/features/home/             # 홈
src/features/library/          # 목록·찾기
src/features/practice/         # 연습 화면
src/data/                      # 카테고리, 타입, 생성된 매니페스트·리듬
src/hooks/, src/lib/           # 재생 제어, 저장, 줄 나눔, 악보 위 위치 계산
docs/spec/                     # 초기 명세 문서
```

## 데이터 파이프라인

```txt
src/data/categories.json ─┐
스트럼 Source/*.png ───────┼─ scripts/prepareStrumAssets.mjs ─→ public/strums/** (원본 · thumbs · score)
scripts/rhythms.source.json┤                                └→ src/data/strumPatterns.generated.ts
src/data/patterns.overrides.json ┘
scripts/rhythms.source.json ─ scripts/buildRhythms.mjs ─→ src/data/strumRhythms.generated.ts
```

- `*.generated.ts`는 직접 고치지 않습니다. 원본(JSON·PNG)을 고치고 `npm run prepare:data`를 돌린 뒤 생성물도 함께 커밋합니다(CI가 최신인지 검사).
- 카테고리 정의(이름·설명·박자·추천 빠르기·원본 폴더)는 `src/data/categories.json` 한 곳에만 있습니다.
- **스크립트가 악보의 기호를 직접 읽어 전사와 비교합니다.** 스트로크 개수·방향·위치·악센트·스타카토가 다르면 경고하고, `npm test`에서는 실패합니다. 재생선과 화살표 위치도 이때 잰 값을 씁니다.
- 폭 1000px 미만인 원본(8분의 12박·8분의 6박)은 확대하면서 선을 또렷하게 다듬습니다.

### 악보 추가

1. `스트럼 Source`의 해당 폴더에 PNG를 넣습니다. 파일명 끝에 `Ex01`, `EX12`, `Ex-5`처럼 예제 번호가 있어야 합니다.
2. `scripts/rhythms.source.json`에 전사를 추가합니다. 없으면 화살표 없이 메트로놈만 나옵니다.
3. `npm run prepare:data`를 돌려 경고를 확인합니다.
   - 같은 카테고리에 같은 번호가 둘이면 오류로 멈춥니다.
   - `categories.json`의 `expectedCount`와 개수가 다르면 경고합니다(`--strict`면 오류).
   - 이미지 가공을 건너뛰려면 `--no-images`를 붙입니다(원본 PNG를 그대로 씀).

### 리듬 전사 (`scripts/rhythms.source.json`)

패턴 id(`<카테고리 id>_exNN`)마다 `subdivision`(한 박 칸 수), `feelTiming`(straight/swing/triplet/compound), `bars`, `strokes[{ step, dir, accent?, staccato?, tie? }]`를 적습니다.

- 셋잇단·겹박자에 16분음표가 섞이면 `subdivision: 6`으로 적습니다.
- 악보에 `(V)`처럼 괄호로 묶여 치지 않는 자리는 `tie: true`로 적습니다. 화면에는 점선 칸("치지 않기")으로 나옵니다.
- `confidence`가 `verified`로 시작하지 않으면 연습 화면에 안내가 붙습니다.

### 난이도·메모 (`src/data/patterns.overrides.json`)

```json
{ "slow-rock_ex01": { "difficulty": "beginner", "notes": "모든 박을 다운으로." } }
```

`difficulty`(beginner/intermediate/advanced)를 적으면 그 값을 쓰고, 없으면 리듬으로 자동 추정합니다(16분음표 35% · 엇박 35% · 업 20% · 밀도 10%). `notes`는 연습 화면에 안내로 나옵니다. `tags`, `recommendedBpm`도 바꿀 수 있습니다.

처음 온 사람에게 권하는 패턴은 `src/data/starter.ts`에 있습니다.

## 검증

- `src/audio/__golden__/timeline.golden.json`은 76개 패턴의 소리 시각을 고정한 기준입니다. 일부러 바꿀 때만 `npx vitest run -u`로 갱신합니다.
- `scripts/lib/scoreLayout.test.ts`는 악보 76장을 다시 읽어 전사와 맞는지 확인합니다.

## 브라우저에 저장하는 것

서버로 보내는 정보는 없습니다. 즐겨찾기, 최근 연습, 패턴별 빠르기, 연습 옵션을 그 기기의 `localStorage`에만 둡니다.

`src/lib/customPatternStorage.ts`는 사용자 악보 업로드를 위한 IndexedDB 뼈대입니다(아직 쓰지 않음).

## 배포

Production: https://strum-viewer.vercel.app

Vercel 프로젝트 `strum-viewer`가 GitHub 저장소 `kimyounggaur/Strum_Viewer`와 연결되어 있습니다. `main`에 push하면 운영 사이트가 바뀌고, 다른 브랜치에 push하면 미리보기 주소가 만들어집니다.
