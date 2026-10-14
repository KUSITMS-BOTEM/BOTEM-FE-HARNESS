# 디자인 토큰을 tailwind.config.js 대신 Style Dictionary @theme 셀렉터로 직접 생성

> 작성일: 2026-10-14

## 맥락

디자인팀이 Tokens Studio(Figma 플러그인)에서 `design-token` 브랜치의 `src/styles/tokens.json`으로 토큰을 Git sync하도록 설정했다. 이 JSON을 실제 CSS로 변환해 Tailwind에 반영하는 방식을 정해야 했다. 참고한 블로그 글(velog.io/@iberis)은 `sd-tailwindcss-transformer`로 Tailwind v3용 `tailwind.config.js`를 생성하는 방식인데, 이 프로젝트는 Tailwind v4(`globals.css`의 `@import "tailwindcss"` + `@theme inline`, config.js 없음)라 그대로 맞지 않았다.

## 결정

Style Dictionary의 `css/variables` 포맷에 `options.selector: '@theme'`을 줘서, 출력 CSS가 `:root {...}`가 아니라 바로 `@theme {...}` 블록이 되도록 한다. 이 파일(`src/styles/tokens.css`)을 `globals.css`에서 `@import`한다.

## 근거

- Tailwind v4 공식 문서가 "별도 CSS 파일에 `@theme` 블록을 두고 `@import`로 가져오는" 패턴을 지원한다 (tailwindcss.com/docs/theme, "Sharing theme variables across projects with @theme and @import").
- Style Dictionary 출력을 Tailwind theme으로 쓰기 위해 토큰 이름을 수동으로 다시 매핑할 필요가 없다 — `selector` 옵션만으로 바로 연결된다.
- `sd-tailwindcss-transformer`는 v3 config 산출물이라 이 프로젝트의 Tailwind v4 설정 방식과 아예 다른 축(JS config vs CSS-native)이라 쓸 수 없었다.

## 버린 대안

- `sd-tailwindcss-transformer`로 `tailwind.config.js` 생성: Tailwind v4는 기본적으로 `tailwind.config.js`를 읽지 않음(`@config` 디렉티브로 억지로 가능하지만 CSS-first 설정과 혼용하는 꼴이라 불필요한 복잡도).
- Style Dictionary가 `:root {...}`로 출력하고 `@theme inline`에서 토큰별로 수동 매핑: 토큰 개수만큼 매핑 코드를 계속 유지해야 해서 번거롭고, 디자인팀이 토큰을 추가/삭제할 때마다 수동 동기화가 필요해짐.

## 영향

- 앞으로 `src/styles/tokens.css`는 `pnpm build:tokens`가 생성하는 빌드 산출물이다. 직접 수정하지 않는다 (`src/styles/tokens.json`을 고치고 다시 빌드).
- 토큰 세트가 여러 개로 늘어나 세트별 분리(`$themes.json` 기반 다중 플랫폼 빌드)가 필요해지면, 이 결정을 깨지 않고 `build-tokens.mjs`의 `source`/`platforms`만 확장하면 된다.
- `design-token` 브랜치에 `tokens.json`이 push되면 GitHub Actions(`.github/workflows/sync-design-tokens.yml`)가 `pnpm build:tokens`를 돌려 `tokens.css`를 같은 브랜치에 커밋하고, `dev`로의 PR을 자동 생성한다. 머지는 사람이 직접 한다 — 리뷰 없이 자동 반영되면 잘못된 토큰 값이 바로 dev에 들어갈 수 있어서다.
- 관련 파일: [src/styles/build-tokens.mjs](../../src/styles/build-tokens.mjs), [src/app/globals.css](../../src/app/globals.css), [.github/workflows/sync-design-tokens.yml](../../.github/workflows/sync-design-tokens.yml)
