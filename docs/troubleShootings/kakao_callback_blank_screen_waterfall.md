# 카카오 로그인 콜백의 빈 화면과 순차 로딩

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #257, 브랜치 `refactor/257-onboarding-performance`, `src/widgets/auth/CallbackContainer.tsx`

## 문제 상황

카카오 동의 뒤 돌아오는 `/auth/callback`에서 두 가지가 느렸다.

- JS가 실행될 때까지 화면이 비어 있었다 (지연·CPU 제한, 캐시 없음 조건에서 약 2초).
- 로그인 응답을 받은 뒤에야 다음 화면의 RSC와 JS 청크를 받기 시작했다.

## 과정

1. 프로덕션 빌드의 `callback.html`을 확인하니 스피너가 없었다. `useSearchParams`를 쓰는 컴포넌트를 감싼 `<Suspense>`에 `fallback`이 없어, 정적 HTML에 아무것도 렌더되지 않았다.
2. 요청 순서를 보니 로그인 응답 → `router.replace` → RSC → 청크가 차례로 이어졌다. 스피너가 뜬 뒤 로그인 요청이 시작되기까지의 간격과 문서 응답 시간은 병목이 아니었다.
3. 처음에는 두 목적지(`/auth/profile-check`, `/home`)를 모두 미리 받으려 했으나 `/home`은 버렸다. 로그인 전에는 `isLoggedIn` 쿠키가 없어 `proxy.ts`가 `/`로 리다이렉트하고, 그 결과가 캐시된다. `/home`까지 미리 받는 비교안은 API 지연 800ms 조건에서 기존 유저가 로그인 뒤 `/`에 도착했다(캐시 있음·없음 각 5/5). 0ms 조건에서는 재현되지 않았다.

## 해결

`src/widgets/auth/CallbackContainer.tsx`

- 로딩 화면을 `loadingView`로 빼 `<Suspense fallback={loadingView}>`에도 렌더한다. 정적 HTML에 스피너가 들어간다.
- `code`가 있으면 로그인 요청과 함께 `router.prefetch("/auth/profile-check")`를 호출한다.

## 개선 결과

| 지표 | 개선 전 | 개선 후 | 측정 도구 |
| ---- | ------- | ------- | --------- |
| 스피너 표시, 캐시 없음 | 2.01~2.17초 | 0.88~0.89초 | Playwright + CDP 제한 |
| 스피너 표시, 캐시 있음 | 0.41~0.43초 | 0.28~0.30초 | 〃 |
| 신규 유저 다음 화면, 캐시 없음, API 800ms | 3.94초 | 3.29초 | 〃 |
| 신규 유저 다음 화면, 캐시 있음, API 800ms | 2.07초 | 1.37초 | 〃 |
| 신규 유저 다음 화면, 캐시 없음, API 0ms | 3.43초 | 3.29초 | 〃 |
| 신규 유저 다음 화면, 캐시 있음, API 0ms | 1.22초 | 1.22초 | 〃 |
| 기존 유저 `/home` 전환, 캐시 없음, API 800ms | 4.37초 | 3.94초 | 〃 |
| 기존 유저 `/home` 전환, 캐시 있음, API 800ms | 2.47초 | 2.31초 | 〃 |
| 기존 유저 `/home` 전환, 캐시 없음, API 0ms | 3.63초 | 3.70초 | 〃 |
| 기존 유저 `/home` 전환, 캐시 있음, API 0ms | 1.69초 | 1.82초 | 〃 |

측정 조건

- `8756dc7`을 복사한 개선 전·후 프로덕션 빌드를 번갈아 5회씩 실행한 중앙값. 시간은 `/auth/callback` 진입 기준.
- Playwright Chromium(Pixel 7), 지연 150ms·다운로드 1.6Mbps·CPU 4배 감속. "캐시 있음"은 `/`를 먼저 방문한 상태.
- API는 브라우저 안 목 응답이며 외부 호스트는 차단했다. 800ms는 실측이 아니라 가정한 지연이다.
- 빌드 환경변수는 `NEXT_PUBLIC_API_BASE_URL`과 `NEXT_PUBLIC_MSW_ENABLED=0`만 지정했다.
- 스피너 표시는 CSS가 적용돼 점이 화면에 폭을 가진 시점, 다음 화면은 신규 유저는 "다음으로" 버튼이 DOM에 생긴 시점, 기존 유저는 URL이 `/home`으로 바뀐 시점(홈 데이터 로딩 제외).
- 실제 백엔드의 `/api/auth/kakao/login` 시간(CORS preflight, 카카오 토큰 교환 포함)은 **미측정**. 실제 카카오 로그인 때 DevTools Network에서 해당 요청 타이밍으로 잰다.

## 남은 한계

- 기존 유저는 쓰지 않는 `/auth/profile-check` 분량(약 30KB)을 더 받고, API가 아주 빠르면 전환이 최대 0.13초 늦다. 신규 유저 이득이 더 커 prefetch를 유지하기로 했다.
- 로그인 요청 시작 시점은 그대로다. JS 다운로드·실행 시간(가장 큰 청크는 gzip 약 119KB, Sentry 코드 포함)은 줄이지 않았다.
- `/auth/*`에 로그인 가드를 추가하면 `/auth/profile-check` prefetch에도 `/home`과 같은 리다이렉트 캐시 문제가 생긴다.
- E2E(`e2e/auth/onboarding.spec.ts`)와 실기기 확인은 하지 않았다.
