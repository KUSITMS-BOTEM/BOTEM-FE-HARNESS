# Sentry를 페이지 로드 뒤에 받아 첫 화면 JS 줄이기

- 분류: 최적화
- 날짜: 2026-12-03
- 관련: 브랜치 `chore/308-lighthouse-ci-add-pages`, `src/lib/sentryClient.ts`, `src/lib/sentryClientInit.ts`, `src/instrumentation-client.ts`

## 문제 상황

`/home`의 Lighthouse Performance가 78, LCP가 5.7s였다(MSW 빌드). 번들 분석에서 Sentry가 초기 JS 중 약 80KB였다. 첫 화면을 그리는 데 쓰지 않는 코드가 React와 같은 청크에 묶여 먼저 실행됐다.

## 과정

1. `instrumentation-client.ts`·`error.tsx`·`global-error.tsx`·`LazyLoadBoundary.tsx`·`queryClient.ts` 5곳이 `@sentry/nextjs`를 정적으로 import했다. 하나라도 남으면 다시 초기 JS에 실린다.
2. 초기화를 늦추면 로드 전 에러를 놓칠 수 있다. 그래서 SDK를 받기 전의 `error`·`unhandledrejection`을 임시 리스너로 받고, 에러가 나면 그 자리에서 SDK를 받아 보고하게 했다.
3. 임시 리스너 해제를 로드 예약 쪽에만 두면, 다른 경로의 에러가 먼저 SDK를 불러왔을 때 같은 에러가 두 번 갈 수 있다. 해제를 「SDK를 받은 시점」에 묶었다.

## 해결

- `sentryClientInit.ts`: `Sentry.init`과 필요한 함수만 export한다. 동적 import로만 불러온다.
- `sentryClient.ts`: `loadSentry`·`captureException`·`captureRouterTransitionStart`·`listenEarlyErrors`. 4개 파일의 `Sentry.captureException`을 이 함수로 바꿨다.
- `instrumentation-client.ts`: `load` 이벤트 뒤 유휴 시간(`requestIdleCallback`, 없으면 `setTimeout`)에 SDK를 받는다. GA 스크립트와 같은 기준이다.

## 개선 결과

`/home`, MSW 빌드, 3회. 「개선 전」은 API preconnect만 적용한 상태다.

| 지표              | 개선 전               | 개선 후                                 | 측정 도구             |
| ----------------- | --------------------- | --------------------------------------- | --------------------- |
| Performance       | 78 (78·78·78)         | **80** (80·80·80)                       | Lighthouse 13.6       |
| LCP               | 5,699ms (5,695~5,709) | **5,221ms** (5,221~5,362)               | 〃                    |
| TBT               | 69ms                  | 50ms                                    | 〃                    |
| FCP               | 907ms                 | 1,224ms (실행마다 0.9s와 1.2s를 오간다) | 〃                    |
| 전체 JS 전송량    | 436KB                 | 430KB                                   | 〃                    |
| 가장 큰 초기 청크 | 116KB                 | **73KB**                                | 〃 (network-requests) |

전체 JS 전송량은 거의 같다. Sentry 청크(53KB)를 없앤 것이 아니라 load 뒤로 미뤘기 때문이다.

Sentry 전송 확인 (가짜 DSN으로 만든 실제 빌드, 랜딩 `/`, Playwright로 전송 요청을 가로챔)

| 항목                                   | 결과                                 |
| -------------------------------------- | ------------------------------------ |
| 로드 전 `error` / `unhandledrejection` | 각각 1번 보고, `handled: false` 유지 |
| 로드 후 에러                           | 1번 보고                             |
| pageload, TTFB, FCP, LCP, CLS, INP     | 전송됨                               |

측정 조건: 로컬 macOS, `Cookie: isLoggedIn=true`, Lighthouse 기본 모바일 시뮬레이션(RTT 150ms, 1.6Mbps, CPU 4배 감속). 작업 트리에 이 작업과 무관한 `MyProfileContainer` 수정이 함께 있었다. `/home`에서 쓰지 않는 파일이다.

## 남은 한계

- **팀 합의 전이다.** 에러 보고 시점이 바뀌는 변경이라 합의 뒤 머지한다.
- `instrumentation-client.ts`가 실행되기 전의 에러는 개선 전에도 Sentry가 받지 못했다. 이 범위는 그대로다.
- SDK 청크 자체를 받지 못하면(네트워크 끊김) 에러를 보고하지 못한다. 개선 전에는 초기 JS에 들어 있어 이런 경우가 없었다.
- SDK를 받기 전에 나간 API 요청은 자동 추적(요청 span, `sentry-trace` 헤더)에서 빠질 수 있다. 느린 회선의 첫 API가 해당한다. 얼마나 빠지는지는 **미측정**이다.
- SDK를 받기 전에 난 에러에는 그 이전의 breadcrumb(클릭·요청 기록)이 없다.
- 실제 Sentry 프로젝트·운영 배포·실기기에서는 **미측정**이다. 배포 뒤 Sentry의 에러 수와 Web Vitals 표본 수가 줄지 않았는지 확인한다.
- 동적 import가 되돌아가지 않도록 막는 자동 검사는 없다. `sentryClient.ts`의 동작(로드 전 보고·중복 방지·실패 후 재시도)은 단위 테스트 8건이 검증한다.
