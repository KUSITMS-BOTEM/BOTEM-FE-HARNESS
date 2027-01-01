# 린트는 oxlint로 하고 ESLint는 Storybook 규칙에만 쓴다

> 작성일: 2027-01-01

## 맥락

린트 속도를 높이려고 oxlint를 도입했다. 기존 규칙 중 Storybook 규칙과 일부 React·Next 규칙은 oxlint에 없고, React Compiler 규칙은 공식 문서에서 실험 단계로 안내한다.

## 결정

코드 전체는 oxlint(`.oxlintrc.json`)가 검사한다. ESLint(`eslint.config.mjs`)에는 Storybook 규칙만 남긴다. `pnpm lint`는 둘을 차례로 돌린다.

## 근거

- 로컬 측정(`time`, 전체 파일 3회 평균): `pnpm lint` 6.4초 → 0.67초. 파일 1개는 0.67초 → 0.15초
- React Compiler 규칙을 ESLint에 남겼을 때는 5.3초였다. 시간의 대부분이 이 분석이라, 실험 단계인 점을 감수하고 옮겼다
- 위반 예시를 기존 설정과 새 설정에 돌려, 아래에 적은 포기한 규칙 외에는 모두 잡히는 것을 확인했다
- 감수한 점
  - `no-location-assign-relative-destination`(Next), `no-deprecated`·`require-render-return`(React), `config`·`gating`(React Compiler 설정 검사)은 더 이상 검사하지 않는다
  - 쓰이지 않는 `eslint-disable` 주석은 경고하지 않는다. ESLint가 oxlint용 주석을 미사용으로 보고 `--fix`로 지우기 때문에 껐다
  - React Compiler 규칙은 oxlint 버전에 따라 결과가 달라질 수 있다

## 버린 대안

- ESLint 완전 제거: Storybook 규칙을 포기하거나 알파 단계인 oxlint JS 플러그인으로 돌려야 한다
- 커밋 훅에만 oxlint 적용: 커밋은 통과하고 CI에서야 걸리는 위반이 생긴다

## 영향

- 규칙을 추가하거나 바꿀 때는 `.oxlintrc.json`을 고친다. 레이어 경계와 접근성 규칙은 `overrides`에 있다
- 예외 주석은 기존처럼 `eslint-disable-*`를 쓴다. oxlint도 인식한다
- 단, 스토리 파일(`*.stories.tsx`)에서 oxlint 규칙을 끌 때는 `oxlint-disable-*`를 쓴다. ESLint에 해당 플러그인이 없어 `eslint-disable-*`는 "규칙을 찾을 수 없음" 오류가 난다. Storybook 규칙을 끌 때만 `eslint-disable-*`를 쓴다
- oxlint를 올린 뒤 React Compiler 규칙에서 새 오류가 나오면 규칙 변화인지 먼저 확인한다
