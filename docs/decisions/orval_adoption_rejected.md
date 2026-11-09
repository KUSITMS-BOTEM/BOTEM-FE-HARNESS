# API 클라이언트를 orval 자동 생성 대신 ky 수동 작성으로 유지하면 안 되나

> 작성일: 2026-11-09

## 맥락

이슈 #51에서 orval(OpenAPI 스펙 기반 코드 생성)을 도입해 `src/apis/generated/`에 커스텀 뮤테이터(`orvalFetch.ts`)까지 연결했다. 적용해보니 세 가지 문제가 겹쳤다.

- **백엔드 의존도가 너무 높음**: 개발 기간이 얼마 남지 않아 BOTEM-BE가 OpenAPI 스펙 응답에 `schema` 대신 `example`만 채워 넣은 엔드포인트가 많다. Swagger UI는 `example`을 렌더링해 타입이 있는 것처럼 보이지만 orval은 `schema`만 읽으므로 생성 타입이 `unknown`이거나 성공 variant가 통째로 빠진다([orval_auth_dedup_deferred.md](orval_auth_dedup_deferred.md)에서 먼저 확인). 스펙이 꼼꼼하게 안 날아오면 생성 코드를 그대로 못 쓴다.
- **API 개수가 적어 자동화 이득이 작음**: 생성된 파일이 54개인데, 이를 위해 `.github/workflows/orval-sync.yml`(디스패치 동기화 파이프라인, 73줄)까지 만들었다. 손으로 쓰면 몇 줄이면 끝나는 엔드포인트 수에 비해 파이프라인 유지 비용이 안 맞는다.
- **기존 ky(`client.ts`) + BFF 구조와 충돌**: orval 기본 fetch 템플릿은 BASE_URL이 안 붙은 상대경로를 넘기고, BOTEM-BE가 응답 content-type을 `*/*`로 선언해 JSON 파싱도 커스텀 뮤테이터에서 우회해야 했다. 인증 헤더 첨부·401 재시도·토큰 갱신(BFF 연동)을 또 재구현하지 않으려 `orvalFetch.ts`가 `client.ts`의 `clientKy`를 다시 감싸는 식으로 겹쳤고, 수정할 때마다 두 레이어를 같이 신경 써야 했다.

## 결정

orval 도입을 하지 않는다. `src/apis/generated/`, `orvalFetch.ts`, `orval.config.ts`, `.github/workflows/orval-sync.yml`을 제거하고 기존 방식(도메인별 `*Service.ts` + ky)으로 되돌린다.

## 근거

- API 개수가 적어 수동 작성 비용이 자동 생성 파이프라인 유지 비용보다 낮다.
- 백엔드 스펙이 `schema`를 보장하지 않는 한 생성 타입을 신뢰할 수 없어, 결국 수동으로 타입을 다시 정의하게 된다 — 자동 생성의 핵심 이점이 사라짐.
- ky + BFF 인증 흐름은 이미 `client.ts`에 구현돼 있고, orval 뮤테이터가 이를 우회 래핑하는 구조는 레이어만 늘리고 이득이 없다.

## 버린 대안

- **백엔드에 스펙 보강(`schema` 추가)을 요청하고 orval을 유지** — 요청은 별도로 해볼 수 있지만, 지금 개발 기간 내 보강이 보장되지 않아 이번 결정의 전제로 삼지 않았다. 스펙이 충분히 보강되면 재도입을 다시 검토할 수 있다.
- **일부 엔드포인트만 orval 유지, 나머지는 수동** — 엔드포인트 단위로 섞으면 어떤 API가 generated인지 매번 확인해야 해 혼란이 더 큼. 전부 수동으로 통일.

## 영향

- 새 API 연동은 `/api-connect` 스킬(도메인별 `*Service.ts` + ky) 패턴을 그대로 따른다.
- [orval_auth_dedup_deferred.md](orval_auth_dedup_deferred.md)는 orval 도입을 전제로 한 하위 결정이라 이 문서로 무효화됨 — README 「폐기」 표로 이동.
- 관련 파일(제거 대상): `orval.config.ts`, `src/apis/generated/`, `src/apis/orvalFetch.ts`, `src/apis/__tests__/orvalFetch.test.ts`, `.github/workflows/orval-sync.yml`, `src/mocks/generated`.
