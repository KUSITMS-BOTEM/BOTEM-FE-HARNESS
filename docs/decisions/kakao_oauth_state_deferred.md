# 카카오 로그인 콜백에 OAuth `state` 검증을 지금 넣지 않는다

> 작성일: 2026-11-05

## 맥락

카카오 로그인 실연동 세션에서 `/security-review`가 Medium 심각도로 지적: `src/app/auth/callback/page.tsx`가 콜백 쿼리의 `code`만 꺼내 바로 `POST /api/auth/kakao/login`에 교환 요청을 보내고, OAuth `state` 파라미터를 생성·검증하지 않는다.

- **공격 시나리오**: 공격자가 자기 카카오 계정으로 로그인을 시작해 받은 인가 `code`를 피해자에게 `https://botem.site/auth/callback?code=<공격자 code>` 형태로 전달. 피해자 브라우저가 이 code를 그대로 교환하면 공격자 계정으로 로그인됨(세션 고정/CSRF 유형). 이 서비스는 계좌 입력을 다루므로 피해자가 로그인 상태에서 입력한 정보가 공격자 계정에 귀속되는 실질적 피해로 이어질 수 있다.
- **FE만으로 고칠 수 없는 구조**: 스웨거(`https://api.botem.site/v3/api-docs`)로 확인한 현재 스펙상 `GET /api/auth/kakao/login-uri`는 `redirectUri`만 받고, `POST /api/auth/kakao/login`의 `KakaoLoginRequest`도 `code`/`redirectUri`만 받는다. 응답 예시의 `loginUri`에도 `state` 쿼리가 없다 — 백엔드가 `state`를 받아 카카오 인가 요청에 실어 보내고, 콜백에서 돌려받은 `state`를 검증하는 경로 자체가 없다. FE가 임의로 `state`를 만들어 sessionStorage에 저장해도, 그 값을 카카오 인가 요청에 실어 보낼 방법이 없어 실질적인 방어가 되지 않는다.

## 결정

이번 세션(실연동 1차)에서는 `state` 검증을 구현하지 않고 보류한다. 백엔드와 API 스펙 협의(로그인 URI 조회·로그인 교환 두 엔드포인트 모두 `state` 파라미터 추가) 후 별도 세션에서 구현한다.

## 근거

- FE 단독 구현은 카카오에 보내는 인가 요청 URL을 FE가 만들지 않는 현재 구조(백엔드가 `loginUri` 전체를 조립)에서는 불가능 — 반쪽짜리(검증 흉내만 내는) 구현을 넣으면 오히려 "방어됐다"는 착각을 준다.
- 이번 세션의 목표는 "백엔드 API가 실제로 붙어 로그인이 끝까지 되는지" 확인이었고, `state`는 별도 백엔드 작업이 선행돼야 하는 독립 이슈.

## 버린 대안

- FE에서 임의 `state`를 생성해 sessionStorage에 저장하고 콜백에서 대조 — 백엔드가 그 값을 카카오 인가 요청에 실어 보내지 않으므로 콜백에 도착하는 `state`는 애초에 FE가 만든 값과 무관해 방어 효과가 없음. 보류.

## 영향

- 다음에 백엔드와 카카오 로그인 API를 다시 논의할 때, `GET /api/auth/kakao/login-uri`·`POST /api/auth/kakao/login` 양쪽에 `state` 파라미터를 추가해달라고 요청해야 한다.
- 백엔드가 `state`를 지원하면 FE는 `src/app/helpers.ts`(로그인 시작)에서 랜덤 `state`를 생성해 `getKakaoLoginUri`에 전달하고 sessionStorage에 저장, `src/app/auth/callback/helpers.ts`(콜백)에서 쿼리의 `state`와 대조 후 불일치 시 `/`로 반려하는 로직을 추가한다.
- 운영 배포(실제 사용자 로그인을 받는 시점) 전에는 반드시 해결해야 하는 항목 — HANDOFF.md 「백엔드에 요청할 사항」에도 기록.
