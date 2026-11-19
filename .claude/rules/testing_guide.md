---
description: 테스트 작성 규칙 (단위·E2E)
paths:
  - "src/**/*.test.ts"
  - "src/**/*.test.tsx"
  - "src/**/__tests__/**"
  - "e2e/**"
  - "vitest.config.ts"
  - "vitest.setup.ts"
  - "playwright.config.*"
---

# Testing Guide

## 스택

- **Vitest** — 단위 테스트. 설정은 `vitest.config.ts`의 `unit` 프로젝트, 공통 setup은 루트 `vitest.setup.ts`.
  - `globals: true`라 `describe` / `it` / `expect` / `vi`는 import 없이 쓴다.
  - 환경은 `jsdom`. 실행은 `pnpm test`.
- **Testing Library** (`@testing-library/react`, `user-event`, `jest-dom`) — 컴포넌트·widget 렌더 테스트.
- **MSW** — API 모킹 전용. ky / fetch를 직접 mock 하지 말 것. 핸들러는 `src/mocks/`.
- **Playwright** — E2E 전용. Vitest로 E2E 작성 금지. 실행은 `pnpm e2e`, UI 모드는 `pnpm e2e --ui`.
- **Storybook** — 컴포넌트 시각 개발·테스트용. `vitest.config.ts`의 별도 `storybook` 프로젝트가 스토리를 검증한다. `unit` 프로젝트(위 Vitest 항목)와는 별개이니 혼동하지 말 것.

## 작성 규칙

- **위치**: 대상 파일과 같은 폴더의 `__tests__/`에 co-location.
  `vitest.config.ts`의 `unit` 프로젝트 include 패턴이 `src/**/__tests__/**/*.test.{ts,tsx}`라 **그 밖의 경로에 둔 테스트는 실행조차 되지 않는다.**
  - 예: `src/utils/__tests__/cn.test.ts`, `src/widgets/login/__tests__/LoginForm.test.tsx`
- **대상**: `hooks` / `utils` / `components` / `widgets`.
- **파일명**: 대상 파일명 + `.test.ts(x)` (예: `useLoginMutation.test.ts`).
- 구현 세부사항(내부 state, 훅 호출 순서)이 아니라 **실제 동작과 결과**를 검증한다.
- `describe` / `it` 설명 문구는 **한국어**로 작성한다.
- E2E 스펙은 `e2e/{도메인}/{기능}.spec.ts`, 도메인별 공통 setup은 `e2e/{도메인}/{도메인}.setup.ts`에 둔다 (예: `e2e/auth/onboarding.spec.ts`, `e2e/auth/auth.setup.ts`). 기능 흐름이 완성된 뒤에 추가한다.

## 우선순위 (평가: 주요 기능 테스트)

- 인증·펀딩/결제·위시 등 핵심 흐름의 `hooks`/`utils`는 반드시 단위 테스트를 둔다. 로딩·에러·빈 상태는 MSW로 응답을 바꿔 검증한다([async_states.md](async_states.md)).
- 단순 표현 컴포넌트는 커버리지 숫자를 채우려고 테스트를 늘리지 않는다.

## E2E 커버리지 기록

핵심 흐름이 생기면 스펙마다 기록한다.

| Spec                          | 사용자 흐름                                                                                                                                        | 핵심 assertion                                                                                                         | 의도적으로 제외한 범위                                                                                                                                                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/auth/onboarding.spec.ts` | 랜딩에서 카카오 로그인 → (신규) `/auth/profile-check` → `/auth/payout-account` → `/home` 온보딩 완료 / (기존) `/auth/callback` → `/home` 즉시 이동 | 신규 유저는 `/home` 진입 시 AddWishBottomSheet(`위시 추가`)가 자동으로 열림, 기존 유저는 열리지 않음; 각 단계 URL 전환 | 실제 카카오 동의 화면 UI(외부 도메인, MSW가 동의 완료 후 콜백 URL을 바로 돌려줌; 기존 유저는 state를 심고 콜백에 직접 진입), state 불일치·코드 누락 등 콜백 실패 경로, profile-check에서 프로필 직접 수정, 계좌번호 클립보드 붙여넣기 |

작성 세부 규칙(셀렉터 우선순위, flaky 처리, MSW 연동 등)은 [e2e 스킬](../skills/e2e/SKILL.md) 참고.

## E2E CI (워크플로 수정 시 참고)

`.github/workflows/e2e.yml`이 PR마다 실행된다. 수정할 때는:

- Playwright 공식 docker 이미지 태그를 `@playwright/test` 패키지 버전과 정확히 일치시킨다 (다르면 브라우저 실행 파일을 못 찾아 실패한다).
- 브라우저 설치 전에 typecheck를 먼저 실행한다.
- report·trace 아티팩트는 실패했을 때만 업로드한다.

## 금지

- 실제 백엔드 호출 금지 — MSW로 모킹한다.
- `Date` / `Math.random` 직접 사용 금지 — `vi.useFakeTimers()` 또는 시드 고정.
- 테스트 안에 `console.log` 잔존 금지 (커밋 훅이 차단한다).
- `__tests__/` 밖에 테스트 파일 생성 금지 (include 패턴에서 누락된다).

## 참고

- 기술 스택(테스트 도구 포함) → [CLAUDE.md](../../CLAUDE.md)의 「기술 스택」 표
- 파일·식별자 네이밍 규칙 → [code_style.md](code_style.md) 「네이밍」
- 테스트 미작성 항목 → BOTEM-PLAN `FE/branch-log/` (`/branchlog`, 브랜치별 작업 기록)
