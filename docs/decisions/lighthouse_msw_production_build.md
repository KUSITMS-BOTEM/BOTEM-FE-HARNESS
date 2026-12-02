# 로그인 뒤 페이지 Lighthouse를 MSW를 켠 production 빌드로 잰다

> 작성일: 2026-11-30

## 맥락

- Lighthouse CI는 랜딩(`/`)만 쟀다. Sentry Web Vitals도 하드 로드(`/`·`/auth/callback`·`/home`)에만 값이 붙어서, 나머지 페이지 성능은 어디서도 볼 수 없었다.
- 로그인 뒤 페이지는 `isLoggedIn` 쿠키가 없으면 `proxy.ts`가 `/`로 보낸다. 실서버 데이터도 CI에서 쓸 수 없다.
- MSW는 운영 사고(실제 로그인을 가짜 응답으로 가로챔)를 막으려고 production 빌드에서 무조건 꺼지게 되어 있었다.

## 결정

`NEXT_PUBLIC_MSW_ENABLED=1`과 `NEXT_PUBLIC_MSW_LIGHTHOUSE=1`이 **둘 다** 켜진 빌드에서만 production에서도 MSW를 켠다. `lighthouse.yml`은 matrix로 두 가지를 잰다. 하나는 기존 실제 빌드(`lighthouserc.json`, `/`)이고, 다른 하나는 MSW 빌드(`lighthouserc.mock.json`, 로그인 뒤 페이지 6개)다. 로그인 상태는 Lighthouse `extraHeaders`로 `Cookie: isLoggedIn=true`를 보내서 흉내 낸다.

## 근거

- 이 플래그는 CI 워크플로에서만 설정한다. Vercel 환경변수에 두 개가 함께 들어가지 않는 한 운영 빌드는 이전처럼 막힌다.
- `extraHeaders`를 쓰면 puppeteer 의존성과 로그인 스크립트를 추가하지 않아도 된다. 클라이언트 코드는 `isLoggedIn`을 `document.cookie`로 읽지 않으니 헤더만으로 충분하다.
- 감수한 점: MSW 빌드는 `MswInit`이 서비스워커 기동까지 화면을 비우고, 목 핸들러에 `delay()`가 있다. 그래서 FCP·LCP가 실제보다 나쁘다. **같은 조건에서 PR 전후를 비교하는 용도로만** 쓰고, 절대값은 실제 빌드(`/`)와 Sentry 수치를 본다.

## 버린 대안

- **로그인 뒤 페이지를 실제 빌드로 측정**: CI에 실서버 계정·데이터가 필요하고, 데이터가 바뀌면 측정이 흔들린다.
- **Playwright(dev 서버)로 Web Vitals 측정**: dev 빌드는 번들이 최적화되지 않아 production 성능과 차이가 더 크다.
- **lhci puppeteerScript로 쿠키 주입**: puppeteer를 새 의존성으로 추가해야 해서 `extraHeaders`보다 무겁다.

## 영향

- 인증 MSW 핸들러(`authService.msw.ts`)는 상대경로가 아니라 `*/api/auth/...`로 등록한다. production 빌드에서는 `getAuthUrl`이 절대 URL을 만들어서, 상대경로 핸들러는 매칭되지 않는다.
- 측정 URL의 동적 ID는 목 데이터에 있는 값(펀딩 12)을 쓴다. 목에 없는 ID를 쓰면 스켈레톤이나 에러 화면을 재게 된다.
- MSW 빌드에는 `NEXT_PUBLIC_API_BASE_URL`(절대 주소)도 넣는다. 없으면 서버 컴포넌트가 있는 공유 페이지가 오류 화면으로 측정된다([경위](../troubleShootings/lighthouse_ci_share_error_page.md)).
- 2026-12-03: 로그인 뒤 설정에 `/wish/recommended`·`/share/92`를 추가하고, 쿠키를 보내지 않는 비회원 설정(`lighthouserc.guest.json`)을 matrix에 더했다.
- 관련: [lighthouse.yml](../../.github/workflows/lighthouse.yml), [lighthouserc.mock.json](../../lighthouserc.mock.json), [MswProvider.tsx](../../src/lib/MswProvider.tsx), [instrumentation.ts](../../src/instrumentation.ts)
