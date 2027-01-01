# 린트는 경고 없이 error로만 막고, AI 룰과 역할을 나눈다

> 작성일: 2027-01-01

## 맥락

`no-unused-vars`·`exhaustive-deps` 등은 `warn`이라 위반해도 커밋과 CI를 통과했다. `interface` 금지처럼 린트가 판정할 수 있는 팀 규칙도 `.claude/rules/`에만 있어 지켜지는지 보장할 수 없었다. 우아한형제들의 [oxlint 전환 글](https://techblog.woowahan.com/28843/)은 경고로 둔 규칙에 위반이 9,000건 넘게 쌓인 사례를 다룬다. 우리는 경고가 0건이라 지금 막는 비용이 가장 작다.

## 결정

켠 규칙은 모두 error로 막는다. ESLint(Storybook 규칙)는 `--max-warnings 0`으로 같은 효과를 낸다. 규칙을 둘 곳은 아래 순서로 정한다.

| 질문 | 둘 곳 |
| --- | --- |
| 지금 환경에서 쓸 일이 없거나 단순 취향인가 | 두지 않는다 |
| 자동으로 고칠 수 있는 포맷인가 | Prettier |
| 린트가 오탐 없이 판정할 수 있는가 | 린트 error |
| 이유·예외·대안 설명이 필요한가 | AI 룰(`.claude/rules/`). 린트로도 판정되면 둘 다 |

이 기준으로 `src`에 `consistent-type-definitions`(type만), `no-danger`, `no-unstable-nested-components`, `no-cycle`, `eqeqeq`(`== null` 허용), `no-console`, `no-debugger`, `no-alert`를 추가했다.

## 근거

- 린트는 같은 코드에 항상 같은 결과를 내고 커밋 훅과 CI에서 막는다. AI 룰은 지켜지지 않을 수 있지만 맥락과 예외를 설명할 수 있다
- 추가한 규칙의 기존 위반은 1건뿐이었다(`queryClient.ts`의 선언 병합용 `interface`, 예외 처리)
- 감수한 점: 작업 중 남긴 `console.log`나 미사용 변수도 커밋을 막는다

## 버린 대안

- 위반 기록 파일(`oxlint-suppressions.json`)로 점진 도입: 쌓인 위반이 없어 필요 없다
- 함수 길이·파일당 컴포넌트 수를 린트로 제한: 걸리는 코드가 각각 124건·8건이고, 팀 규칙도 "분리 검토" 수준이거나 예외가 있어 AI 룰에 둔다
- `enum` 금지를 린트로: 여기에 쓰려던 `no-restricted-syntax`가 oxlint 1.100.0에 없어 AI 룰로 유지한다
- Prettier를 oxfmt로 교체: Tailwind 클래스 정렬 결과를 따로 검증해야 해 이번에는 하지 않는다

## 영향

- 새 규칙은 `warn`으로 켜지 않는다. 막을 수 없으면 AI 룰에 둔다
- 예외는 `eslint-disable-next-line 규칙 -- 이유` 형식으로 이유를 함께 적는다
- 도구 구성은 [oxlint_with_eslint.md](oxlint_with_eslint.md)를 본다
