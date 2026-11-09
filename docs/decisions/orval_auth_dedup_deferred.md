# ky 뮤테이터 교체하면서 authService.ts ↔ generated/auth 중복도 같이 정리하면 안 되나

> 작성일: 2026-11-09

## 맥락

이슈 #51(ky 클라이언트 연동) 작업 중, orval이 생성한 `src/apis/generated/auth/auth.ts`(`kakaoLogin`·`reissue`·`logout`·`getKakaoLoginUri`)가 손으로 작성한 `src/apis/auth/authService.ts`와 같은 백엔드 엔드포인트를 가리키는 게 확인됐다. 뮤테이터를 ky 기반으로 바꾸는 김에 "둘 다 쓸 이유가 있나"는 질문이 자연히 따라옴.

확인해보니 `generated/auth` 쪽 응답 타입(`kakaoLoginResponse`, `reissueResponse`, `logoutResponse`)이 전부 `{ data: unknown; status: number }`다. 원인은 백엔드(BOTEM-BE) OpenAPI 스펙(`https://api.botem.site/v3/api-docs`)의 `/api/auth/kakao/login` 200 응답에 `schema`가 없고 `example`만 있기 때문 — 직접 fetch해서 확인한 결과 `content["*/*"]`에 `example`만 있고 `schema` 키 자체가 없었다. Swagger UI는 이 `example`을 렌더링해 마치 타입이 정의된 것처럼 보이지만, orval은 `schema`만 읽어 타입을 생성하므로 `unknown`이 나온다. auth 관련 엔드포인트(login/reissue/logout) 전반이 같은 상태로 보인다 — `payout-account` 등 다른 도메인은 `schema`가 정상이라 타입이 정확히 생성됐다.

## 결정

이번 세션(#51)은 ky 기반 커스텀 뮤테이터 교체만 진행한다. `authService.ts` ↔ `generated/auth/auth.ts` 중복 정리는 백엔드 스펙에 `schema`가 보강된 뒤로 미룬다.

## 근거

- 지금 상태로 `authService.ts`를 generated 코드로 대체하면 `KakaoLoginResponse` 등 수동으로 정의한 타입 안전성을 잃는다(`data: unknown`이 됨).
- 스펙 보강은 백엔드(BOTEM-BE) 작업이 선행돼야 하는 별도 범위 — 이번 세션 목표(ky 클라이언트 연동)와 섞으면 범위가 커진다.

## 버린 대안

- **지금 바로 authService.ts를 generated 함수 호출로 교체** — `unknown` 타입을 그대로 감내하거나 수동 타입 단언을 덧붙여야 해서, 오히려 orval 도입 전보다 타입 안전성이 후퇴한다. 기각.

## 영향

- `src/apis/auth/authService.ts`는 당분간 유지. orval이 생성한 auth 코드(`src/apis/generated/auth/`)는 타입 없이는 실사용 의미가 적어 당장 쓰지 않는다.
- 선행 조건: 백엔드에 `/api/auth/kakao/login`·`/api/auth/reissue`·`/api/auth/logout` 등 auth 엔드포인트 응답에 (example이 아니라) `schema`를 추가해달라고 요청. 요청·반영 후에는 이 문서를 폐기하지 말고 새 결정 파일로 중복 정리 방향(`authService.ts` 삭제 여부, generated 함수를 apis 서비스로 직접 쓸지 등)을 기록한다.
- 관련 파일: `src/apis/auth/authService.ts`, `src/apis/generated/auth/auth.ts`, `orval.config.ts`.
