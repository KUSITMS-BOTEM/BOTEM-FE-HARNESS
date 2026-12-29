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
- 새 화면(페이지·시트)을 거치는 E2E 스펙은 화면이 다 그려진 뒤 `expectNoA11yViolations(page, "화면 이름")`(`e2e/a11y.ts`)을 호출한다. soft 단언이라 흐름은 끝까지 가고 위반은 화면별로 모아 보고된다. 검사 전에 마우스를 치우고 애니메이션이 끝나길 기다리며, 색 대비는 알려진 토큰 조합(`KNOWN_LOW_CONTRAST`)만 허용한다.
- 새 오버레이(시트·확인 창·팝오버·펼침 메뉴)는 `e2e/keyboard/overlay-focus.spec.ts`의 `CASES`에 추가해 키보드 동선(열면 포커스가 안으로, Esc로 닫힘, 연 버튼으로 복귀)을 검증한다.

## 우선순위 (평가: 주요 기능 테스트)

- 인증·펀딩/결제·위시 등 핵심 흐름의 `hooks`/`utils`는 반드시 단위 테스트를 둔다. 로딩·에러·빈 상태는 MSW로 응답을 바꿔 검증한다([async_states.md](async_states.md)).
- 단순 표현 컴포넌트는 커버리지 숫자를 채우려고 테스트를 늘리지 않는다.

## E2E 커버리지 기록

핵심 흐름이 생기면 스펙마다 기록한다.

| Spec                                          | 사용자 흐름                                                                                                                                                                                                                                                                                                                     | 핵심 assertion                                                                                                                                                                                                                                                               | 의도적으로 제외한 범위                                                                                                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/auth/onboarding.spec.ts`                 | 랜딩에서 카카오 로그인 → (신규) `/auth/profile-check` → `/auth/payout-account` → `/home` 온보딩 완료 / (기존) `/auth/callback` → `/home` 즉시 이동                                                                                                                                                                              | 신규·기존 유저 모두 `/home` 진입 시 `위시 추가`가 자동으로 열리지 않음; 각 단계 URL 전환                                                                                                                                                                                     | 실제 카카오 동의 화면 UI(외부 도메인, MSW가 동의 완료 후 콜백 URL을 바로 돌려줌; 기존 유저는 state를 심고 콜백에 직접 진입), state 불일치·코드 누락 등 콜백 실패 경로, profile-check에서 프로필 직접 수정, 계좌번호 클립보드 붙여넣기 |
| `e2e/home/funding-card-open.spec.ts`          | 홈 펀딩 카드 → 공개 화면: 마감 전 100% 달성(EARLY_COMPLETE) / 마감·확인 대기 없음(CLOSED_OPEN) / 마감·확인 대기 있음(CLOSED_PENDING → 입금 확인 시트에서 전체 받았어요 → 팡! 열어보기)                                                                                                                                          | 각 카드의 `/funding/{id}/reveal` 이동, CLOSED_OPEN은 "보탬을 보냈어요" 제목, CLOSED_PENDING은 입금을 다 확인해야 열기 버튼 노출                                                                                                                                              | 펑 연출(`reducedMotion: "reduce"`로 건너뜀), 19번 공개 화면 내용(결과 목에 데이터 없음), 메시지 열어보기 이후                                                                                                                         |
| `e2e/home/funding-close.spec.ts`              | 진행 중 펀딩 카드 → 상세 더보기 → 조기 마감 확인 / 마감 전 달성 서프라이즈 → 지금 보내기·마감일에 보낼게요                                                                                                                                                                                                                      | 조기 마감 시 `POST /api/fundings/16/close` 요청과 확인 Dialog 닫힘, 지금 보내기 시 `/funding/23/surprise-gift` 이동, 마감일 선택 시 홈 유지                                                                                                                                  | 마감 뒤 카드 상태 변화(마감 목이 상태를 저장하지 않음), 선물 준비 화면 이후                                                                                                                                                           |
| `e2e/home/gift-verification.spec.ts`          | 공개 후 인증 전 카드 → 구매 확인 "예" → `/funding/12/verify`에서 인증 사진·감사 메세지 입력 → 보내기                                                                                                                                                                                                                            | 사진·메세지가 모두 있어야 제출 활성화, 제출 후 공유 시트 노출                                                                                                                                                                                                                | "아직 안 샀어요"(결과 화면 이동), 인증 후 홈 카드 제거, 공유 동작                                                                                                                                                                     |
| `e2e/home/funding-open.spec.ts`               | 플로팅 버튼 → 펀딩 추가 → 위시 선택 → 금액(기본 상품 가격) → 마감일·사연 → 대표 계좌 → 확인 시트 펀딩 열기 / 펀딩 없는 홈의 추천 위시로 열기 / 진행 중 5개 한도에서 펀딩 추가                                                                                                                                                   | `POST /api/fundings` 성공 응답과 확인 시트 닫힘(실패 시 시트가 남음), 추천 위시는 위시 선택 단계 없이 금액 단계로 시작, 한도면 시트 대신 FUNDING_019 안내                                                                                                                    | 개설 뒤 홈 카드 추가(개설 목이 상태를 저장하지 않음), 요청 본문(MSW 서비스워커가 가로채 Playwright에서 읽히지 않음), 확인 시트의 미리보기·단계별 수정, `?open=funding` 자동 열기                                                      |
| `e2e/home/wish-add.spec.ts`                   | 플로팅 버튼 → 위시 추가 → 추천 상품 상세 → 위시에 담기                                                                                                                                                                                                                                                                          | `/wish/recommended/3` → `/wish/3` 이동과 "위시에 추가됐어요" 토스트                                                                                                                                                                                                          | 상품 요청(`/wish/request`), 홈 위시 탭 반영, 이미 담은 상품                                                                                                                                                                           |
| `e2e/friends/friend-profile.spec.ts`          | 친구(4) 프로필 → 서프라이즈 열기 → 위시 선택 → 금액 → 마감일·공개일 → 프로필 노출 예 → 계좌 → 확인 / 진행 중 서프라이즈가 있는 친구(6)의 위시 상세 → 이 상품으로 펀딩 열기                                                                                                                                                      | 서프라이즈 시작 시트 노출, 진행 중 서프라이즈가 있어도 위시 상세 CTA가 개설 시트(금액 정보)를 엶(Figma FRND-PG-006)                                                                                                                                                          | 같은 위시 중복 개설 시 서버 판정, 개설 한도 초과, 친구 아님(404)                                                                                                                                                                      |
| `e2e/auth/route-guard.spec.ts`                | 비로그인으로 보호 경로(`/home`·`/funding/13`·`/my`) 진입 / 로그인 상태로 랜딩 진입 / 비로그인으로 공유 링크 진입                                                                                                                                                                                                                | 보호 경로는 `/`로, 로그인 랜딩은 `/home`으로 이동, 공유 링크는 URL이 유지되고 "카카오로 3초 만에 보태기"가 보임                                                                                                                                                              | 토큰 만료·reissue 실패 뒤 가드(`AUTH_EXPIRED`), `(afterLogin)` 하위 모든 경로 나열                                                                                                                                                    |
| `e2e/share/participation.spec.ts`             | 비로그인 공유 링크(12)의 카카오 로그인 버튼 → 목 로그인 → 같은 공유 페이지로 복귀 / 신규 회원 코드로 로그인 → 프로필 확인 → 계좌 등록 → 같은 공유 페이지로 복귀 / 회원의 보태기 → 금액·확정 → 편지 → 송금 안내 → 완료 / 인증 완료 기록을 심은 회원의 공유 링크 진입 / 없는 키·취소 펀딩(95) 키 진입 / 서버 조회 500(93) 키 진입 | `/share/{key}/complete`에서 보낸 이름 문구, `/share/{key}/gift` 이동과 인증 사진·참여 인원, 404 펀딩은 not-found를 거쳐 `/`로 이동, 500은 error.tsx 오류 화면(다시 시도·닫기)에서 닫기로 `/` 이동                                                                            | 메시지 보태기, 내 보탬 확인·수정, 비로그인 인증 결과 리다이렉트(서버 목이 localStorage를 못 읽음 — `docs/decisions/server_component_msw_node.md`), dev 서버의 HTTP 404 상태(스트리밍이라 200)                                         |
| `e2e/funding/reveal-result.spec.ts`           | 로그인 → `/funding/13/reveal`(달성, 메시지 8개) → 메시지 열어보기 → 롤링페이퍼 → 선물 받으러 가기 → `/funding/13/result`                                                                                                                                                                                                        | 공개 화면의 참여 인원·모은 금액, 결과 화면의 모은 금액 제목·상품명·쿠팡 구매 버튼                                                                                                                                                                                            | 홈 카드 → 공개 진입(funding-card-open이 검증), 목표 미달(12)·메시지 0개 분기, 쿠팡 이동                                                                                                                                               |
| `e2e/surprised/surprised-flow.spec.ts`        | 홈 공개 카드(96) → `/surprised/96/reveal` → 롤링페이퍼 → 선물 받으러 가기 → 목표 미달 결과 → 차액으로 구매 / 목표 달성(94) 공개 → 결과 → 쿠팡 구매 / 공개(22) → 롤링페이퍼 → 감사카드 보내기 → 고마운 친구들 → 감사 카드 보내기 / 받은 서프라이즈 상세(22) → 롤링페이퍼 보기 / 공개 전(98) 진입                                 | 공개 화면 참여 인원·모은 금액, 결과 분기별 버튼(미달: 다른 선물 고르기·차액으로 구매, 달성: 쿠팡 구매만), 달성 결과의 선물 인증 안내, 새 탭이 쿠팡 주소로 이동, 구매 뒤 "다른 선물 고르기" 숨김, 감사 카드 완료 문구와 공유 버튼, 상세 롤링페이퍼엔 선물 CTA 없음, 잠금 안내 | 쿠팡 실제 페이지(빈 응답으로 막음), 공유 동작(OS 공유창), 입금 미확인 보탬의 감사 카드(FUNDING_049), 메시지 0개 분기, 마이 메뉴 → 지난 펀딩 시트 → 상세 진입                                                                          |
| `e2e/surprised/surprised-change-gift.spec.ts` | `/surprised/22/result` → 다른 선물 고르기 → 위시 1 선택 → 이 선물로 변경하기 → 쿠팡에서 선물 사러 가기 → 뒤로 가기                                                                                                                                                                                                              | 모인 금액 안의 AVAILABLE 위시만 후보(1·5, 금액 초과 3·펀딩 중 2 제외), 변경 뒤 CTA 전환과 선물 인증 안내, 새 탭이 바꾼 상품 주소로 이동, 결과 화면에 바꾼 상품·"변경한 선물"과 고르기 버튼 숨김                                                                              | "상품 보기"로 추천 상품에서 위시 담기, 기존 선물 보기 시트, 단종 위시, 마감 후 변경 거부(409)                                                                                                                                         |
| `e2e/home/load-states.spec.ts`                | 홈 펀딩 목록 조회 실패(실패 쿠키) → 다시 시도 → 카드 표시 / 펀딩·위시 없는 빈 홈(EMPTY)                                                                                                                                                                                                                                         | 실패 안내 "홈 정보를 불러오지 못했어요"와 재시도 뒤 펀딩 카드 영역, 빈 홈의 "위시 추가하기" CTA                                                                                                                                                                              | no-funding·프로필 조회 실패 분기, 재시도 중 로딩 버튼, 위시 탭 실패                                                                                                                                                                   |
| `e2e/funding/detail-load-error.spec.ts`       | `/funding/16` 관리 상세 조회 실패(실패 쿠키) → 전역 오류 확인 창 닫기 → 다시 시도 → 상세 표시                                                                                                                                                                                                                                   | 전역 오류 Dialog, 실패 화면의 sr-only h1·뒤로가기와 재시도 안내, 재시도 뒤 상품명                                                                                                                                                                                            | 폴링 중 일시 장애(quietRefetch), 결과 조회 실패                                                                                                                                                                                       |
| `e2e/friends/friends-empty.spec.ts`           | 친구 0명(홈 시나리오 EMPTY)으로 `/friends` 진입                                                                                                                                                                                                                                                                                 | "전체 0명"과 "아직 친구가 없어요" 빈 상태, 초대링크 전송 버튼 활성                                                                                                                                                                                                           | 친구 목록 조회 실패·재시도, 초대링크 공유 동작(단위 테스트가 검증)                                                                                                                                                                    |
| `e2e/keyboard/overlay-focus.spec.ts`          | 키보드로 오버레이 열기 → Tab 순회 → Escape: 펀딩 상세 더보기 시트 / 조기 마감 확인 창 / 펀딩 열기 마감일 팝오버 / 홈 추가 메뉴                                                                                                                                                                                                  | 열면 포커스가 안으로(펼침 메뉴는 버튼에 남음), 모달은 Tab이 바깥 페이지 요소로 새지 않음, 팝오버의 Escape는 바깥 시트를 남김, 닫으면 연 버튼으로 포커스 복귀                                                                                                                 | 스크린리더 실사용(VoiceOver 실기기 점검은 troubleShootings 체크리스트), 모바일 터치 동선                                                                                                                                              |
| `e2e/keyboard/member-participation.spec.ts`   | 회원이 공유 링크(12)를 마우스 없이 Tab·Enter·Space·글자 입력만으로: 보태기 → 금액·확정 → 편지 → 송금했어요 → 완료하기 → 완료                                                                                                                                                                                                    | Tab만으로 "보태기" 도달, 확인 창이 열리면 포커스가 창 안으로, 체크박스는 Space로 토글, 완료 화면의 보낸 이름 문구와 `h1` 1개                                                                                                                                                 | 시트 안 Tab 순회·Esc 복귀(overlay-focus가 오버레이 4종만 검증), 스크린리더 실사용(`docs/a11y_verification.md` 수동 표)                                                                                                                |

홈·친구 스펙은 `e2e/home/helpers.ts`의 `loginToHome`으로 로그인 목 쿠키(`isLoggedIn`·`refreshToken`)와 홈 시나리오 쿠키(`botem-mock-home-scenario`, `src/apis/home/homeService.msw.ts`)를 심고 시작한다. 카카오 콜백은 onboarding 스펙만 거친다. 조회 실패 화면은 실패 쿠키(`botem-mock-failure`, `src/mocks/mockFailure.ts`)를 심었다가 지운 뒤 다시 시도를 누른다. 서버 컴포넌트 조회 실패는 쿠키가 닿지 않아 정해 둔 펀딩 id(93) 공유 키로 만든다.

작성 세부 규칙(셀렉터 우선순위, flaky 처리, MSW 연동 등)은 [e2e 스킬](../skills/e2e/SKILL.md) 참고.

## E2E CI (워크플로 수정 시 참고)

`.github/workflows/e2e.yml`이 PR마다 실행된다. 수정할 때는:

- Playwright 공식 docker 이미지 태그를 `@playwright/test` 패키지 버전과 정확히 일치시킨다 (다르면 브라우저 실행 파일을 못 찾아 실패한다). 같은 이미지를 `ci.yml`의 `storybook-a11y` 잡도 쓰므로 함께 올린다.
- 브라우저 설치 전에 typecheck를 먼저 실행한다.
- HTML 리포트(`playwright-report`)는 통과해도 항상 업로드하고(보관 7일), 영상·trace(`test-results`)는 실패했을 때만 업로드한다.
- 실행이 끝나면(취소 제외) `.github/scripts/notifyE2eResult.mjs`가 Actions 요약(테스트별 결과 표 포함)과 디스코드(`BOTEM_DISCORD_PR_ISSUE_WEBHOOK_URL`)로 통과·실패·재시도 후 통과 개수와 실패 테스트를 보낸다. 결과는 `playwright.config.ts`의 CI 전용 JSON 리포터(`e2e-results.json`)에서 읽는다.

## Lighthouse 측정용 목 (목 수정 시 참고)

Lighthouse CI는 목 데이터로 화면을 잰다. 아래 값을 바꾸거나 지우면 오류·스켈레톤 화면이 측정된다. 측정 대상 전체는 [deploy.md](deploy.md) 「Lighthouse CI」에 있다.

- 펀딩 12: `/funding/12`, `/share/12`
- 펀딩 92(`MOCK_GIFT_VERIFIED_FUNDING_ID`): 처음부터 선물 인증이 끝난 펀딩. `/share/92`가 `/gift`로 이동한다
- 친구 2: `/share/profile/2`
- `src/mocks/requireAccessTokenHandler.ts`: 측정 빌드에서 토큰 없는 요청에 401을 준다. 비회원 화면이 브라우저에서 부르는 공개 API는 여기서 예외로 둔다

## 금지

- 실제 백엔드 호출 금지 — MSW로 모킹한다.
- `Date` / `Math.random` 직접 사용 금지 — `vi.useFakeTimers()` 또는 시드 고정.
- 테스트 안에 `console.log` 잔존 금지 (커밋 훅이 차단한다).
- `__tests__/` 밖에 테스트 파일 생성 금지 (include 패턴에서 누락된다).

## 참고

- 기술 스택(테스트 도구 포함) → [CLAUDE.md](../../CLAUDE.md)의 「기술 스택」 표
- 파일·식별자 네이밍 규칙 → [code_style.md](code_style.md) 「네이밍」
- 테스트 미작성 항목 → BOTEM-PLAN `FE/branch-log/` (`/branchlog`, 브랜치별 작업 기록)
