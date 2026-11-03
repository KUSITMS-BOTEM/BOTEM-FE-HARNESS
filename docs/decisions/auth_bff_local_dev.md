# 로컬 개발(localhost)에서 인증 API를 Next.js API Routes로 중계(BFF)하는가

> 작성일: 2026-11-03

## 맥락

[auth_token_storage_dual.md](auth_token_storage_dual.md)에서 refreshToken을 백엔드가 `Set-Cookie`로 직접 심어주는 httpOnly 쿠키로 정하면서, "이게 BFF(Next Route Handler로 모든 요청 중계)가 필요하다는 뜻은 아니다"라고 정리했다. 이 판단은 **프론트와 백엔드가 같은 site일 때**만 유효하다.

이후 백엔드 PR([BOTEM-BE#29](https://github.com/KUSITMS-BOTEM/BOTEM-BE/pull/29))에서 refreshToken 쿠키 속성을 `SameSite=Lax`로 확정했다. `Lax`는 same-site 요청에만 쿠키를 전송한다. 운영 배포가 `botem.site`(프론트)·`api.botem.site`(백엔드)로 도메인을 맞추면 두 origin은 같은 루트 도메인을 공유하는 same-site라 문제가 없다 — 이 전제는 PR 본문에도 머지 조건으로 명시돼 있다.

그런데 로컬 개발은 `localhost:3000`에서 실행된다. `localhost`는 `botem.site`와 아무 관계가 없는 완전히 다른 site이므로, `SameSite=Lax` 쿠키는 CORS의 `Access-Control-Allow-Credentials`나 ky의 `credentials: "include"` 설정과 무관하게 애초에 브라우저가 전송 대상으로 보지 않는다. 즉 로컬에서 운영 API(`api.botem.site`)를 직접 호출하면 로그인은 되어도 refreshToken 쿠키가 브라우저에 붙지 않아 재발급·로그아웃이 깨진다.

## 결정

**로컬 개발 환경에 한해** Next.js API Routes로 인증 관련 요청(로그인 콜백 처리, 재발급, 로그아웃)을 중계하는 BFF를 둔다.

- Next 서버(`localhost:3000` 자신)가 서버-투-서버로 `api.botem.site`를 호출한다. 서버 간 요청은 브라우저가 아니므로 `SameSite` 정책이 적용되지 않는다.
- 백엔드 응답의 `Set-Cookie`(refreshToken)를 Next 서버가 그대로 전달하지 않고, **`localhost` 자신의 명의로 다시 `Set-Cookie`** 한다. 브라우저 입장에서는 쿠키 발급자가 같은 origin(`localhost:3000`)이 되어 `SameSite=Lax`로도 정상 전송된다.
- 프로덕션(`botem.site`)은 이 중계가 필요 없다 — `clientApi`가 `api.botem.site`를 기존처럼 직접 호출한다. BFF는 로컬 개발 전용이다.

## 근거

- `SameSite=Lax`는 same-site 요청에만 쿠키를 붙이는 브라우저 레벨 정책이라, CORS 설정으로 우회할 수 없다 — 중계 서버를 통해 "같은 origin에서 쿠키를 발급"하는 구조 변경 외에 해결책이 없다.
- 백엔드가 CSRF 방어 목적으로 고른 `SameSite=Lax`를 환경별로 바꿔달라고 요청하지 않아도 된다 — 프론트 쪽에서만 닫히는 문제라 백엔드 설정에 의존성을 추가하지 않는다.
- 운영 환경은 도메인 정렬로 이미 same-site가 보장되므로 모든 요청을 BFF로 바꾸는 과잉 설계를 하지 않는다. 로컬 개발이라는 좁은 범위로 한정한다.

## 버린 대안

- **로컬 개발용으로 백엔드에 `SameSite=None` 분기를 요청** — 환경별 쿠키 정책 분기는 백엔드 설정 복잡도와 관리 부담을 늘리고, 운영에는 불필요한 보안 트레이드오프(`None`은 `Lax`보다 CSRF에 더 열려 있음)라 기각.
- **`/etc/hosts`로 `dev.botem.site`를 로컬 IP에 매핑해 same-site처럼 보이게 함** — 팀원 전원이 로컬 환경을 수동으로 맞춰야 해 온보딩 비용이 크고, HTTPS 인증서 문제도 별도로 생겨 기각.
- **로컬에서는 인증 플로우를 아예 테스트하지 않고 운영에서만 확인** — 재발급·로그아웃처럼 쿠키에 의존하는 로직을 로컬에서 검증 못 하면 회귀를 배포 후에야 발견하게 되어 기각.

## 영향

- 로그인 콜백(`src/app/auth/callback/page.tsx`), 재발급, 로그아웃 요청은 로컬 개발 시 `api.botem.site`가 아니라 **같은 origin의 Next Route Handler**(예: `src/app/api/auth/*`)를 거치도록 분기가 필요하다. 구현은 별도 세션에서 진행.
- 프로덕션 빌드에서는 이 중계 경로를 쓰지 않고 기존처럼 `clientApi`가 `NEXT_PUBLIC_API_BASE_URL`(`https://api.botem.site`)을 직접 호출한다 — 환경별 분기 기준은 구현 시 확정.
- [auth_token_storage_dual.md](auth_token_storage_dual.md)의 "BFF로 중계할 필요 없다"는 서술은 **프로덕션(same-site) 전제**에서만 유효하다. 로컬 개발 전제는 이 문서가 보완한다.
