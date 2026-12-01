# 펀딩 없는 홈의 no-funding 요청을 펀딩 목록과 동시에 보내기 (409 콘솔 에러로 되돌림)

> **결과: 되돌림.** 펀딩 없는 홈 LCP는 −802ms 줄었다. 그러나 펀딩 있는 홈에서 409가 콘솔 에러로 찍혀 CI `/home` 권장사항이 100 → 96으로 떨어졌다. 그래서 PR #279에서 순차 요청으로 되돌리고, 백엔드에 응답 변경을 요청했다. 아래 「되돌린 이유」를 본다.

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #274, 브랜치 `refactor/274-home-friends-performance`, `src/hooks/queries/home/useHomeNoFundingQuery.ts`, `src/widgets/home/HomeFundingTab.tsx`, `src/lib/queryClient.ts`

## 문제 상황

펀딩이 없는 사용자의 홈(MSW 시나리오 `WISH_ONLY`)만 사진 요청 전 대기가 길었다. 다른 시나리오는 약 1,180ms인데 이 시나리오는 1,986ms였다(Lighthouse `lcp-breakdown-insight`의 Resource load delay).

## 과정

1. **요청 순서를 확인했다.** `/api/home/no-funding`은 `/api/home/fundings` 응답이 끝난 직후에야 시작했다(1,455ms 끝 → 1,458ms 시작). 위시 목록 응답은 이미 와 있었지만, LCP 사진(첫 추천 위시)은 no-funding 응답 뒤에야 받았다.
2. **원인은 `useHomeNoFundingQuery({ enabled: hasNoFunding })`이었다.** 펀딩이 0개인지 알아야 요청을 시작하는 구조다.
3. **동시에 보내는 비용을 확인했다.** 서버는 펀딩이 있는 사용자에게 no-funding을 409 `HOME_001`로 답한다. 그래서 동시에 보내면 펀딩이 있는 사용자는 홈에 올 때마다 409 요청이 하나 늘어난다. 또 기본 retry(`queryClient.ts`)가 `HOME_001`을 빼지 않아서 그대로 두면 3번 더 재시도한다. Sentry 보고(`reportUnexpectedError`)는 지정한 코드만 보내므로 `HOME_001`은 해당하지 않았다.
4. **검토한 대안**
   - 펀딩이 0개일 때 fundings 응답에 추천 위시·닉네임·D-day를 함께 담아 달라고 백엔드에 요청한다. 요청이 낭비되지 않지만 백엔드 작업이 필요하다.
   - 보류한다.
   - 사용자와 상의해 FE에서 동시에 보내기로 했다.

## 해결

- `useHomeNoFundingQuery`: `enabled` 인자를 없애고 펀딩 목록과 동시에 요청한다.
- `queryClient.ts`: `HOME_001`을 재시도하지 않는 코드(`NON_RETRYABLE_CODES`)에 넣었다. 다시 물어도 답이 같기 때문이다.
- `HomeFundingTab`: 실패 판정(`hasNoFunding && isError && !data`)은 그대로다. 펀딩이 있으면 409가 와도 화면에 영향이 없다. 펀딩 mutation은 모두 `homeQueryKey` 앞부분으로 무효화하므로 두 조회는 항상 같이 다시 조회된다.
- 테스트: 펀딩 카드가 있을 때 no-funding이 실패해도 에러 화면을 띄우지 않는지(`HomeFundingTab.test.tsx`), `HOME_001`을 재시도하지 않는지(`queryClient.test.ts`) 확인한다.

## 개선 결과

측정 도구: 로컬 Lighthouse 13.6.0 Node API(모바일·simulate·CPU 4배), 401 재현 MSW production 빌드([reload_token_reissue_before_first_request.md](reload_token_reissue_before_first_request.md) 적용 뒤), 3회. 실측(observed) 값의 중앙값이다.

| 항목 | 개선 전 | 개선 후 |
| --- | --- | --- |
| `WISH_ONLY` no-funding 요청 시작 | 1,458ms | 651ms (다른 요청과 동시) |
| `WISH_ONLY` observed LCP | 2,284ms | 1,482ms (−802ms) |
| `SINGLE_FUNDING` observed LCP | 1,482ms | 1,482ms |
| `SINGLE_FUNDING` no-funding 요청 | 없음 | 409 1건 (재시도 없음) |

- Lighthouse 점수는 두 시나리오 모두 79~81로 변화가 측정 오차 수준이다.
- 운영: 미측정. 운영 계정에 펀딩이 있어서, 펀딩이 없는 홈은 펀딩이 없는 계정으로 재야 한다.

## 되돌린 이유

- PR #279의 CI Lighthouse에서 `/home` 권장사항(best-practices)이 100 → 96이 됐다(#273·#276은 100).
- 원인은 `errors-in-console` 감사다. 펀딩 있는 홈에서 `GET /api/home/no-funding`이 409를 받으면 브라우저가 `Failed to load resource: ... 409 (Conflict)`를 콘솔에 직접 찍는다. 로컬에서도 `SINGLE_FUNDING`이 적용 전 100(감사 통과), 적용 후 96(409 1건)으로 같은 결과가 나왔다.
- 브라우저가 찍는 네트워크 에러는 JS로 숨길 수 없다. 운영 사용자 브라우저에도 매번 같은 에러가 남는다.
- 펀딩 있어도 200(예: `state: "HAS_FUNDING"`)을 주거나, fundings가 비었을 때 no-funding 정보를 함께 주도록 백엔드에 요청했다. 반영되면 다시 동시 요청으로 바꾼다.

## 남은 한계

- 펀딩이 있는 사용자는 홈에 올 때마다, 그리고 홈 캐시를 무효화할 때마다 409 요청이 하나씩 늘어난다. 백엔드 응답이 바뀌면(fundings가 비었을 때 no-funding 정보를 함께 주는 방식) 이 요청을 없앨 수 있다.
- 홈 시나리오 중 MSW 목에 펀딩이 있는 7개는 개선 전과 수치가 같다(요청 하나만 늘어남).
