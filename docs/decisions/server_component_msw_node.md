# 서버 컴포넌트 요청도 같은 MSW 핸들러(msw/node)로 가로챈다

> 작성일: 2026-12-02

## 맥락

목 모드(`NEXT_PUBLIC_MSW_ENABLED=1`)에서도 서버 컴포넌트의 `fetch`(`src/apis/server.ts`)는 Node에서 실행돼 브라우저 서비스 워커를 거치지 않는다. 그래서 `/share/{shareKey}` 첫 렌더(`getShareFunding`)가 실서버 상태에 좌우됐고, E2E도 공유 페이지를 목 데이터로 열 수 없었다. 

## 경위 (2026-11-20, `feat/200-share-funding-cta-flow`)

목 모드인데도 `/share/1` 접속 때 서버 컴포넌트가 `인증이 필요합니다.`(`src/apis/server.ts`의 unwrap)로 터졌다. 프론트 변경은 없었고, 백엔드가 숫자 ID 상세 조회(`GET /api/fundings/{fundingId}`)를 공유 키 경로로 옮겨 숫자 ID 호출이 공개로 열려 있지 않게 된 것이 원인이었다. 목 모드에서도 이 호출은 실서버로 나가고 있었다. 수정 뒤 `/share/mock-share-key-12`가 목 데이터로 열리는 것을 dev 서버 재시작 후 브라우저에서 직접 확인했다(수치 측정은 하지 않음). 목 공유 키는 `mock-share-key-{fundingId}`(`src/mocks/mockShareKey.ts`)이고 `mock-share-key-99`는 개설자 화면 확인용이다.

## 결정

서버 컴포넌트 요청은 브라우저와 같은 `handlers`를 쓰는 `msw/node`(`src/mocks/server.ts`)로 가로챈다. `src/instrumentation.ts`의 `register()`에서 `MswProvider`와 같은 조건일 때만 켜고, production에서는 꺼진다.

## 근거

- 핸들러가 한 벌이라 브라우저 요청과 서버 요청의 목 응답이 어긋나지 않는다
- Playwright webServer가 이미 `NEXT_PUBLIC_MSW_ENABLED=1`로 서버를 띄우므로 E2E 설정을 바꿀 필요가 없다
- 감수한 것: `instrumentation`은 서버 기동 때만 실행돼 `NEXT_PUBLIC_MSW_ENABLED`를 켜거나 핸들러를 바꾸면 dev 서버를 재시작해야 한다
- 주의: msw 3.x는 미처리 요청 옵션 이름이 `onUnhandledRequest`가 아니라 `onUnhandledFrame`이다(`server.listen({ onUnhandledFrame: "bypass" })`). 개발 서버가 `register()`를 다시 불러도 `listen`이 겹치지 않게 `globalThis.__mswServerStarted`로 막는다. 조건별 동작은 `src/__tests__/instrumentation.test.ts`로 검증한다

## 버린 대안

- **서버용 응답을 환경 변수로 따로 돌려주기**: 같은 API의 목 응답을 두 벌 관리하게 된다
- **Playwright `page.route`**: 브라우저 요청만 가로채고 Next 서버(Node)의 `fetch`는 못 가로챈다. 게다가 브라우저 요청도 MSW 서비스 워커가 먼저 가로챈다

## 영향

- 서버 핸들러는 `document.cookie`·localStorage를 읽지 못한다. 쿠키·localStorage로 상태를 바꾸는 목(홈 시나리오 쿠키, 선물 인증 완료 기록 `src/mocks/mockGiftVerifications.ts`)은 브라우저 요청에만 적용된다
  - 예: 비회원 `/share/{shareKey}`는 서버가 받은 값을 hydrate하고(`staleTime` 60초) 다시 조회하지 않아, localStorage의 인증 완료 기록이 반영되지 않는다. E2E에서 인증 결과 리다이렉트를 볼 때는 마운트 때 다시 조회하는 로그인 상태로 들어간다(`e2e/share/participation.spec.ts`)
- 같은 이유로 E2E의 조회 실패 쿠키(`botem-mock-failure`, `src/mocks/mockFailure.ts`)도 브라우저 요청에만 적용된다. 서버 컴포넌트 조회 실패는 정해 둔 id(`MOCK_SERVER_ERROR_FUNDING_ID`)의 공유 키로 만든다
- 서버 컴포넌트가 새 API를 부르면 `src/mocks/` 핸들러도 함께 추가해야 목 모드에서 열린다
