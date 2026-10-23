# 인증 토큰을 쿠키에 non-httpOnly 평문으로 저장

> 작성일: 2026-10-23

## 맥락

카카오 로그인 플로우에서 `src/proxy.ts`(구 middleware)가 accessToken 유무로 `/` ↔ `/main` 라우트를 가드한다. proxy는 서버에서 실행돼 `localStorage`/`sessionStorage`를 읽을 수 없고 쿠키만 읽을 수 있다. 또한 로그인 콜백(`/auth/callback`)은 클라이언트 컴포넌트가 백엔드 로그인 API를 직접 호출해 토큰을 받는 구조라, 클라이언트 JS가 토큰 값을 쥐고 있어야 쿠키에 쓸 수 있다.

## 결정

accessToken/refreshToken을 **쿠키**에 저장한다. 클라이언트에서 `document.cookie`로 직접 쓰는 **non-httpOnly, 평문** 쿠키로 한다 (`src/utils/authCookie.ts`에서 set/clear).

## 근거

- httpOnly 쿠키는 `Set-Cookie` 응답 헤더로만 설정 가능해 브라우저 JS로 쓸 수 없다. 콜백 페이지가 클라이언트에서 직접 로그인 API를 호출하는 지금 구조에서 httpOnly를 쓰려면 Next Route Handler가 모든 로그인/재발급 요청을 중계해 서버가 대신 Set-Cookie를 심어야 한다 — 이 중계 레이어(BFF)는 MVP 범위를 넘어선다.
- 토큰 자체가 이미 백엔드가 발급한 서명된 JWT라 클라이언트에서 추가로 암호화해 저장할 실익이 없다 (키 관리 복잡도만 늘어남).
- 같은 이유로 `proxy.ts`도 쿠키 **존재 여부만** 확인하고 서명/만료는 검증하지 않는다 — 만료 처리는 백엔드 401 응답 + reissue 흐름이 담당.

## 버린 대안

- **localStorage/sessionStorage** — proxy.ts가 서버에서 돌아 읽을 수 없어 기각.
- **Route Handler 경유 httpOnly 쿠키** — 가장 안전하지만 모든 인증 요청에 중계 레이어가 필요해 MVP 범위에서 보류. XSS 우려가 커지면 이 방식으로 교체.
- **클라이언트 측 쿠키 값 암호화** — 토큰이 이미 서명된 JWT라 중복 보호이고, 키 관리 부담만 늘어 기각.

## 영향

- non-httpOnly라 XSS 발생 시 토큰 탈취 위험을 감수한다. 이 위험이 커지면 Route Handler 경유 httpOnly로 교체할 것 — 그 전까지 다른 저장 방식을 임의로 도입하지 말 것.
- `src/proxy.ts`는 쿠키 존재 여부만으로 가드하고, 서명/만료 검증을 추가하지 않는다.
- 관련 파일: `src/proxy.ts`, `src/utils/authCookie.ts`.
- `.claude/rules/security.md` 「인증 토큰」 섹션에 이 결정을 반영.
