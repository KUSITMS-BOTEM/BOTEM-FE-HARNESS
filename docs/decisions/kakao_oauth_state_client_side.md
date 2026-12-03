# 카카오 로그인 콜백 OAuth `state` 검증을 FE만으로 구현한다

> 작성일: 2026-11-05

## 맥락

카카오 로그인 실연동 중 `/security-review`가 Medium으로 지적했다. 콜백(`src/app/auth/callback`)이 쿼리의 `code`만 꺼내 바로 `POST /api/auth/kakao/login`으로 교환하고, `state`를 생성·검증하지 않는다.

- 공격 시나리오: 공격자가 자기 카카오 계정으로 로그인을 시작해 받은 인가 `code`를 피해자에게 콜백 URL로 전달한다. 피해자 브라우저가 이를 교환하면 공격자 계정으로 로그인된다(login CSRF).
- 이 서비스는 계좌 정보를 다루는 크라우드펀딩이라 피해자가 입력한 정보가 공격자 계정에 귀속되는 피해가 실질적이다.

## 결정

- 로그인 시작(`src/app/helpers.ts`): 백엔드가 준 `loginUri`에 FE가 생성한 `state`(`crypto.randomUUID()`)를 쿼리로 덧붙인 뒤 그 URL로 이동한다. 같은 값을 `sessionStorage`(`src/utils/kakaoOauthState.ts`)에 저장한다.
- 콜백(`src/app/auth/callback/helpers.ts`): 쿼리의 `state`를 저장된 값과 대조한다. 없거나 다르면 로그인 교환을 호출하지 않고 `/`로 반려한다.

## 근거

- 브라우저가 카카오 인가 URL로 이동하는 코드(`window.location.href = data.loginUri`)는 FE가 쥐고 있어서, 이동 직전에 쿼리를 덧붙일 수 있다. 카카오는 인가 요청에 실린 `state`를 콜백에 그대로 돌려주므로 백엔드 스펙 변경 없이 FE 단독으로 대조할 수 있다.

## 버린 대안

- 백엔드가 `state`를 생성해 `loginUri`에 심어주길 기다리기: FE만으로 지금 막을 수 있는데 기다릴 이유가 없다.

## 번복 이력

처음에는 "백엔드가 `loginUri` 전체를 조립하므로 FE가 `state`를 인가 요청에 실을 방법이 없다"고 판단해 구현을 보류했다(당시 스펙: `GET /api/auth/kakao/login-uri`는 `redirectUri`만 받고, 로그인 교환도 `code`/`redirectUri`만 받음). `/security-review`로 다시 확인하니 이 전제가 틀렸다. 이동 직전에 FE가 URL을 바꿀 수 있기 때문이다. 같은 날 보류 결정을 폐기하고 이 문서로 일원화했다.

## 영향

- 이후 백엔드가 `state`를 직접 검증하는 기능을 추가해도 이중 방어가 되어 무해하다. 그때 이 FE 검증을 제거할 필요는 없다.
