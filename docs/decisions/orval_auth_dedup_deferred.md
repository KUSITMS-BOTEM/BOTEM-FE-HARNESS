# ky 뮤테이터 교체하면서 authService.ts·userService.ts ↔ generated/auth·generated/user 중복도 같이 정리하면 안 되나

> 작성일: 2026-11-09

## 맥락

이슈 #51(ky 클라이언트 연동) 작업 중, orval이 생성한 `src/apis/generated/auth/auth.ts`(`kakaoLogin`·`reissue`·`logout`·`getKakaoLoginUri`)가 손으로 작성한 `src/apis/auth/authService.ts`와 같은 백엔드 엔드포인트를 가리키는 게 확인됐다. 뮤테이터를 ky 기반으로 바꾸는 김에 "둘 다 쓸 이유가 있나"는 질문이 자연히 따라옴.

확인해보니 `generated/auth` 쪽 응답 타입(`kakaoLoginResponse`, `reissueResponse`, `logoutResponse`)이 전부 `{ data: unknown; status: number }`다. 원인은 백엔드(BOTEM-BE) OpenAPI 스펙(`https://api.botem.site/v3/api-docs`)의 `/api/auth/kakao/login` 200 응답에 `schema`가 없고 `example`만 있기 때문 — 직접 fetch해서 확인한 결과 `content["*/*"]`에 `example`만 있고 `schema` 키 자체가 없었다. Swagger UI는 이 `example`을 렌더링해 마치 타입이 정의된 것처럼 보이지만, orval은 `schema`만 읽어 타입을 생성하므로 `unknown`이 나온다.

이후 `src/apis/user/userService.ts` ↔ `src/apis/generated/user/user.ts`(`getMyProfile`·`updateMyProfile`·`completeOnboarding`·`withdraw`)도 같은 패턴으로 겹치는 걸 확인하며 재검증했는데, **같은 문제가 auth만의 일이 아니었다**: `GET /api/users/me/profile`의 200 응답도 스펙에 `example`만 있고 `schema`는 401에만 달려 있다(`$ref: ApiResponseMyProfileResponse`). 그래서 `generated/user/user.ts`의 `getMyProfileResponse` 타입은 401(에러) variant만 있고 200(성공) variant가 아예 없다. 반대로 `payout-account`(`PUT /api/users/me/payout-accounts/{accountId}`)는 200 응답에 실제 `schema`(`$ref`)가 달려 있어 타입이 정확히 생성된다 — 직접 fetch로 재확인함. 즉 이 문제는 "auth 도메인"이 아니라 **백엔드가 특정 엔드포인트의 성공 응답에 `example`만 달고 `schema`를 빠뜨린 경우**에 전반적으로 발생하는 스펙 작성 습관 문제로 보인다.

## 결정

이번 세션(#51)은 ky 기반 커스텀 뮤테이터 교체만 진행한다. `authService.ts`/`userService.ts` ↔ `generated/auth`·`generated/user` 중복 정리는 백엔드 스펙에 `schema`가 보강된 뒤로 미룬다.

## 근거

- 지금 상태로 `authService.ts`/`userService.ts`를 generated 코드로 대체하면 수동으로 정의한 타입 안전성을 잃는다(auth는 `data: unknown`, user는 성공 variant 자체가 없음).
- 스펙 보강은 백엔드(BOTEM-BE) 작업이 선행돼야 하는 별도 범위 — 이번 세션 목표(ky 클라이언트 연동)와 섞으면 범위가 커진다.
- 이 문제는 도메인이 아니라 엔드포인트 단위(그 응답에 `schema`가 있는지)로 갈리므로, 나중에 다른 도메인에서도 같은 증상(생성 타입이 `unknown`이거나 성공 variant가 없음)이 보이면 똑같이 "해당 엔드포인트는 아직 generated로 못 바꾼다"고 판단하면 된다 — 도메인 전체를 일괄 판단할 필요 없음.

## 버린 대안

- **지금 바로 authService.ts/userService.ts를 generated 함수 호출로 교체** — 타입 안전성이 orval 도입 전보다 후퇴한다. 기각.

## 영향

- `src/apis/auth/authService.ts`, `src/apis/user/userService.ts`는 당분간 유지. `generated/auth`·`generated/user`는 해당 엔드포인트들의 타입이 불완전해 당장 쓰지 않는다. (단, `generated/user`의 `updateMyProfile`은 아직 손으로도 안 만든 엔드포인트라 이 중복에 해당하지 않음 — 스펙이 고쳐지면 그때 추가 여부 판단.)
- 선행 조건: 백엔드에 "성공 응답에도 `example`이 아니라 `schema`를 달아달라"고 전반적으로 요청. 지금까지 확인된 대상은 `/api/auth/kakao/login`·`/api/auth/reissue`·`/api/auth/logout`·`/api/users/me/profile` 200 응답. 요청·반영 후에는 이 문서를 폐기하지 말고 새 결정 파일로 중복 정리 방향(해당 서비스 삭제 여부, generated 함수를 apis 서비스로 직접 쓸지 등)을 기록한다.
- 관련 파일: `src/apis/auth/authService.ts`, `src/apis/user/userService.ts`, `src/apis/generated/auth/auth.ts`, `src/apis/generated/user/user.ts`, `orval.config.ts`.
