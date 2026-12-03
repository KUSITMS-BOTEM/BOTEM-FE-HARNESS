# 새로고침 직후 401 왕복을 선제 재발급으로 없애기

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #274, 브랜치 `refactor/274-home-friends-performance`, `src/apis/client.ts`, `src/app/(afterLogin)/layout.tsx`, `src/mocks/requireAccessTokenHandler.ts`

## 문제 상황

운영(botem.me)의 `/home`과 `/friends`는 cold load LCP가 7.3s 안팎이었다(MCP trace, 모바일 412×823, CPU 4배, Slow 4G, 페이지당 3회). 화면이 데이터를 받기까지 다음 순서를 매번 거쳤다.

1. 토큰 없이 API 요청(`/home`은 4개, `/friends`는 2개) → 모두 **401**
2. `POST /api/auth/reissue`
3. 약 300ms 빈 시간
4. 같은 API를 새 토큰으로 다시 요청

401을 받은 뒤 다시 요청할 때까지 `/home`은 1,478 · 1,604 · 1,513ms, `/friends`는 1,484 · 1,495ms가 걸렸다(나머지 1회는 값을 못 뽑음). 로그인한 뒤의 모든 페이지가 새로고침할 때마다 이 시간을 그대로 기다린다.

## 과정

1. **로컬 측정에서는 보이지 않았다.** MSW 측정 빌드(커밋 `de594ae`)는 `/home` 시나리오 8개가 79~80점, `/friends`가 100점이었다. MSW 목은 Authorization을 검사하지 않아서 401 흐름이 없었다. 운영을 trace로 재서야 401 4건이 보였다.
2. **원인은 `beforeRequest`의 조건이었다.** accessToken은 메모리(Zustand)에만 있다([auth_token_storage_dual.md](../decisions/auth_token_storage_dual.md)). 그래서 새로고침하면 토큰이 사라진다. 그런데 `beforeRequest`는 토큰이 *있고 만료됐을 때만* 미리 재발급했다. 토큰이 아예 없으면 Authorization 없이 보내고, `afterResponse`가 401을 받은 뒤에야 재발급해 `ky.retry`로 다시 보냈다. 이 결정 문서의 「영향」에도 "앱 진입 시 선제적으로 재발급을 시도하는 부트스트랩이 필요할 수 있다"고 적혀 있었다.
3. **3번의 300ms 빈 시간은 ky 재시도 backoff였다.** 기본 지연이 `0.3 × 2^0`초다. 측정 빌드에서도 reissue가 끝나고(665ms) 다시 요청하기까지(967ms) 같은 간격이 보였다.
4. **토큰이 없다는 것만으로는 로그인 여부를 알 수 없었다.** 게스트도 토큰이 없다. 토큰이 없을 때마다 무조건 재발급하면, 게스트가 쓰는 `/share` 화면이 재발급 실패(AUTH_EXPIRED)로 깨진다. proxy가 로그인을 보장하는 `(afterLogin)` 화면에서만 표시하기로 했다. (2026-12-03 정정: 처음에는 `isLoggedIn` 쿠키가 httpOnly라 JS가 읽지 못한다고 적었으나, 이 쿠키는 HttpOnly가 아니다. [auth_token_storage_dual.md](../decisions/auth_token_storage_dual.md))
5. **전후 비교가 가능하게 측정 빌드에 401을 재현했다.** 선례는 [msw_mock_chunk_faker_removal.md](msw_mock_chunk_faker_removal.md)다. `NEXT_PUBLIC_MSW_LIGHTHOUSE` 빌드의 브라우저 worker에만, 맨 앞에 핸들러를 하나 둔다. 이 핸들러는 Authorization 없는 `/api/*`(`/api/auth/*` 제외)에 401을 돌려주고, 나머지는 다음 핸들러로 넘긴다. 서버 컴포넌트 목(`mocks/server.ts`)은 원래 토큰 없이 요청하므로 건드리지 않았다.

## 해결

- `src/apis/client.ts`: 모듈 변수 `hasSession`과 `markSessionStarted()`를 추가했다. `beforeRequest`는 `accessToken ? isTokenExpired(accessToken) : hasSession && !signedOut`일 때 먼저 재발급을 기다린다. 동시에 나가는 요청은 기존 `refreshPromise` 하나를 같이 기다리므로 reissue는 한 번만 나간다.
- `src/app/(afterLogin)/layout.tsx`: 렌더 중에 `markSessionStarted()`를 부른다. 자식 쿼리는 자식 effect에서 요청을 시작하는데, 자식 effect는 부모 effect보다 먼저 실행된다. 그래서 부모 effect에서 표시하면 이미 늦다. 렌더는 부모가 먼저이고, 값을 true로만 바꾸므로 여러 번 불려도 결과가 같다.
- 로그아웃 뒤(`signedOut`)와 게스트 화면은 지금처럼 토큰 없이 보낸다.
- (PR 리뷰 반영) 재발급이 인증 거부로 실패하면 `sessionRejected`를 켜서, 이후 요청은 예전처럼 토큰 없이 보낸다. 레이아웃이 다시 렌더되면서 세션 표시가 또 켜져도 이 값은 그대로 유지된다. 안 그러면 만료 뒤 앱 안에서 이동한 게스트 `/share` 요청까지 재발급에 막혀 `AUTH_EXPIRED`로 끝난다. 선제 재발급이 거부되면 원요청을 보내지 않고 기존과 같이 AUTH_EXPIRED로 끝난다.
- `src/mocks/requireAccessTokenHandler.ts`, `src/mocks/browser.ts`: 측정 빌드 전용 401 재현.
- 단위 테스트 4건(`src/apis/__tests__/client.test.ts`): 재발급을 한 번만 하고 401 없이 토큰을 싣는지, 게스트와 로그아웃 뒤에는 재발급하지 않는지, 선제 재발급이 거부되면 원요청을 보내지 않는지 확인한다.

## 개선 결과

측정 도구: 로컬 Lighthouse 13.6.0 Node API(lhci 기본값과 같은 모바일·simulate·CPU 4배), 401 재현을 넣은 MSW production 빌드, 3회. 실측(observed) 값의 중앙값이다.

| 항목 | 개선 전 | 개선 후 |
| --- | --- | --- |
| `/home` 401 응답 수 | 4 | 0 |
| `/home` 홈 데이터 응답 완료 | 1,979ms | 1,659ms (−320ms) |
| `/home` observed LCP | 1,807ms | 1,484ms (−323ms) |
| `/friends` 401 응답 수 | 2 | 0 |
| `/friends` 친구 목록 응답 완료 | 1,453ms | 1,145ms (−308ms) |
| `/friends` observed LCP | 335ms | 334ms (데이터 전에 그리는 요소라 그대로) |
| `/my/profile` 401 응답 수 | 1 | 0 |
| `/my/profile` 프로필 응답 완료 | 951ms | 649ms (−302ms) |
| `/my/profile` observed LCP | 957ms | 668ms (−289ms) |

- `/my/profile`은 나중에 따로 쟀다. 개선 전은 `client.ts`·`(afterLogin)/layout.tsx`·`client.test.ts`만 커밋 `620ed70`(401 재현 목만 있는 상태)으로 잠시 되돌려 빌드했고, 개선 후는 `9502fda`로 빌드했다. 두 빌드 모두 Lighthouse 점수 84, simLCP 약 4.49s로 같았다. 시뮬레이션 LCP는 JS 실행 경로가 좌우해 이 변경이 반영되지 않는다.
- 운영 `/my/profile` 개선 전(같은 MCP trace 조건, 3회): LCP 7,119 · 6,953 · 7,077ms. 프로필 API 401 → 재발급 → 다시 요청에 1,554 · 1,526 · 1,510ms가 걸렸고, LCP 요소가 프로필 응답 뒤에 그리는 문구라 이 시간이 LCP에 그대로 더해졌다.

- 로컬은 왕복이 수 ms라 줄어든 시간 대부분이 재시도 backoff(300ms)다. 운영은 401 왕복(preflight 포함)이 약 600ms라 더 많이 줄 것으로 예상한다.
- **운영 전후: 미측정.** 배포 뒤 같은 조건(Chrome DevTools MCP `performance_start_trace`, 모바일 412×823×1.75, CPU 4배, Slow 4G, `ignoreCache`, 페이지당 3회)으로 `/home`·`/friends`·`/my/profile`을 다시 재서 LCP와 401 유무를 이 표에 더한다. 개선 전 운영 LCP는 `/home` 7,788 · 7,347 · 7,256ms, `/friends` 6,644 · 7,355 · 7,367ms다.
- Lighthouse 시뮬레이션 점수(80~83)와 simLCP는 실행마다 흔들리고 방향도 일정하지 않아 판단 근거로 쓰지 않았다.

## 남은 한계

- 측정 빌드에 401 재현을 넣은 뒤로 CI Lighthouse(`lighthouserc.mock.json`)도 reissue 목 지연(300ms)을 거친다. 이전 CI 수치와 바로 비교하지 않는다.
- reissue는 여전히 첫 쿼리가 요청을 보낼 때 시작한다(JS 실행 뒤). 더 당기려면 hydration 전에 시작해야 하고, 그러려면 로그인 여부를 HTML에 실어 보낼 방법이 필요하다.
- 요청마다 CORS preflight(OPTIONS)가 붙는다. 백엔드의 `Access-Control-Max-Age` 설정은 확인하지 않았다.
- `/home`과 `/friends`의 운영 LCP 중 약 5초는 JS를 받고 실행하는 데 쓰인다(첫 API 요청이 약 5.0~5.6s에 시작). 이번 변경과는 별개다.
