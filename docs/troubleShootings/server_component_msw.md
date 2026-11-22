# 서버 컴포넌트 fetch가 MSW를 안 타서 목 모드에서도 실서버 상태에 좌우되던 문제

- 분류: 트러블슈팅
- 날짜: 2026-11-20
- 관련: 브랜치 `feat/200-share-funding-cta-flow`, 커밋 `4fc37b8`, `src/instrumentation.ts`, `src/mocks/server.ts`, `src/apis/server.ts`, `src/__tests__/instrumentation.test.ts`

## 문제 상황

`NEXT_PUBLIC_MSW_ENABLED=1`로 목 모드를 켰는데도 `/share/1` 접속 때 서버 컴포넌트가 `인증이 필요합니다.`(`src/apis/server.ts`의 unwrap)로 터졌다. 전날까지는 화면이 정상이었고 프론트 변경도 없었다.

원인은 백엔드가 숫자 ID 상세 조회(`GET /api/fundings/{fundingId}`)를 공유 키 경로로 옮겨 숫자 ID 호출이 더는 공개로 열려 있지 않게 된 것이었다. 목 모드에서도 이 호출은 실서버로 나가고 있었다.

## 과정

- 원인 후보: FE 변경 → 변경 이력이 없어 제외. 서버 응답 변경 → Swagger에서 숫자 ID 상세 조회가 사라진 것으로 확인.
- 그런데 목 모드면 서버 응답이 바뀌어도 영향이 없어야 했다. MSW 브라우저 서비스 워커는 **브라우저 요청만** 가로채고, 서버 컴포넌트의 `fetch`(`serverApi`)는 Node에서 실행되어 서비스 워커를 거치지 않는다. 그래서 `/share/...` 첫 렌더만 실서버 상태에 좌우됐다.
- 검토한 대안: 서버 컴포넌트용 호출만 따로 환경 변수로 목 응답을 돌려주는 방법 → 핸들러를 두 벌 관리하게 되어 버렸다. 기존 MSW 핸들러를 그대로 재사용할 수 있는 `msw/node`를 택했다.

## 해결

- `src/mocks/server.ts`에 `msw/node`의 `setupServer`로 같은 핸들러를 올린다.
- `src/instrumentation.ts`의 `register()`(nodejs 런타임)에서 `NODE_ENV !== "production"`이고 `NEXT_PUBLIC_MSW_ENABLED === "1"`일 때만 `server.listen({ onUnhandledFrame: "bypass" })`를 시작한다. 브라우저 쪽 `MswProvider`와 같은 조건이고, production에서는 값과 무관하게 막는다.
- 개발 서버가 `register()`를 다시 불러도 `listen`이 겹치지 않도록 `globalThis.__mswServerStarted`로 막는다.
- `GET /api/fundings/share/:shareKey` 핸들러를 추가하고 목 공유 키는 `mock-share-key-{fundingId}`(`src/mocks/mockShareKey.ts`)로 정했다. `mock-share-key-99`는 개설자 화면 확인용이다.
- 조건별 동작은 `src/__tests__/instrumentation.test.ts`로 검증한다.

## 개선 결과

| 지표 | 개선 전 | 개선 후 | 측정 도구 |
| ---- | ------- | ------- | --------- |
| 목 모드에서 서버 컴포넌트 첫 렌더가 실서버에 의존 | 의존 (`/share/1`이 `인증이 필요합니다.`로 실패) | 의존하지 않음 (`/share/mock-share-key-12`가 목 데이터로 열림) | 사용자가 dev 서버 재시작 후 브라우저에서 직접 확인 |

수치 측정은 하지 않았다(`미측정`). 확인한 것은 동작 여부뿐이다.

## 남은 한계

- msw 3.x는 미처리 요청 옵션 이름이 `onUnhandledRequest`가 아니라 `onUnhandledFrame`이다. 옛 이름을 쓰면 동작하지 않으니 주의.
- `instrumentation.ts`는 서버 기동 때만 실행되므로 `NEXT_PUBLIC_MSW_ENABLED`를 켜거나 핸들러 등록을 바꾼 뒤에는 dev 서버를 재시작해야 한다.
- 이 설정은 개발·목 모드 전용이다. 서버 컴포넌트가 새 API를 부를 때마다 `src/mocks/` 핸들러도 함께 추가해야 목 모드에서 열린다.
