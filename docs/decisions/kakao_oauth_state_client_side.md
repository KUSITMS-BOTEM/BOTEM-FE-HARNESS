# 카카오 로그인 콜백 OAuth `state` 검증을 FE만으로 지금 구현한다

> 작성일: 2026-11-05

## 맥락

[kakao_oauth_state_deferred.md](kakao_oauth_state_deferred.md)에서 "백엔드가 `loginUri`를 전부 조립하므로 FE가 `state`를 카카오 인가 요청에 실어 보낼 방법이 없다"는 이유로 `state` 검증을 보류했다. `/security-review`로 다시 확인한 결과 이 전제가 틀렸다: `src/app/helpers.ts`에서 브라우저가 실제로 카카오 인가 URL로 이동하는 코드(`window.location.href = data.loginUri`)는 FE가 쥐고 있고, 이동 직전에 그 URL에 쿼리를 추가할 수 있다. 카카오는 인가 요청에 실려간 `state`를 콜백에 그대로 돌려주므로, 백엔드 스펙 변경 없이도 FE 단독으로 대조할 수 있다.

## 결정

- 로그인 시작(`src/app/helpers.ts`): 백엔드가 준 `loginUri`에 FE가 생성한 `state`(`crypto.randomUUID()`)를 쿼리로 추가한 뒤 그 URL로 이동. 같은 값을 `sessionStorage`(`src/utils/kakaoOauthState.ts`)에 저장.
- 콜백(`src/app/auth/callback/helpers.ts`): 쿼리의 `state`를 `sessionStorage`에 저장된 값과 대조. 없거나 불일치하면 로그인 교환(`POST /api/auth/kakao/login`)을 호출하지 않고 `/`로 반려.

## 근거

- 이 서비스는 계좌 정보를 다루는 크라우드펀딩이라 login CSRF(공격자가 자기 code를 피해자에게 심어 공격자 계정으로 로그인시키는 것)의 피해가 실질적이다.
- FE가 `loginUri`로 이동하는 시점을 가지고 있다는 게 핵심 — 백엔드 응답을 그대로 쓰지 않고 쿼리를 덧붙여도 카카오 인가 서버는 그 쿼리를 그대로 받아들이고 콜백에 되돌려준다.

## 버린 대안

- 백엔드가 `state`를 생성해 `loginUri`에 심어주길 기다리는 것(기존 결정) — FE만으로 지금 바로 막을 수 있는데 불필요하게 기다리는 선택이라 폐기.

## 영향

- `kakao_oauth_state_deferred.md`는 전제가 틀린 폐기 결정으로 분류 (`docs/decisions/README.md` 「폐기」 표 반영).
- 이후 백엔드가 `state`를 자체적으로 검증하는 기능을 추가하면 이중 방어가 되어 무해하다 — 그때 가서 이 FE 검증을 제거할 필요는 없다.
