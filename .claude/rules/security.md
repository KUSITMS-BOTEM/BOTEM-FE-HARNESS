---
description: 보안 규칙 (API 통신·환경변수 취급 시)
paths:
  - "src/apis/**"
  - ".env*"
---

# Security

## .env 파일 처리

- `.env.example` 외 `.env.*` 직접 수정 절대 금지.
- 변경이 필요하면 변경값과 키 이름만 사용자에게 알리고, 사용자가 직접 편집한다.
- `.env*` 파일을 커밋에 포함시키지 말 것 (`/commit` 스킬이 차단하지만 수동 작업에서도 확인).

## API Key 노출

이 레포는 Next.js다. `.env*`에 넣은 값은 기본적으로 **서버에서만 읽을 수 있다** — Server Component·Route Handler·Server Action·middleware에서만 접근되고 클라이언트 번들에는 포함되지 않는다. `NEXT_PUBLIC_` 접두사를 붙인 값만 클라이언트 번들에 노출된다.

- 시크릿 키(백엔드 API 키 등)는 **접두사 없이** 저장하고 서버 쪽 코드에서만 사용한다.
- `NEXT_PUBLIC_` 접두사는 클라이언트에 노출돼도 되는 값에만 붙인다 (예: API base URL — 백엔드 계약 확정 후 정리, 그 외 값은 **[미정]**).
- 시크릿 키가 필요한 외부 API 호출은 클라이언트 컴포넌트에서 직접 하지 않는다. 그런 기능이 필요하면 구현 전에 사용자에게 먼저 확인한다.

<!-- BOTEM-PLAN 기획 문서의 인증 모델이 확정되면 아래 「인증 토큰」 섹션 갱신 필요 -->

## 인증 토큰

- **refreshToken**과 **accessToken**은 저장 방식이 다르다 (하이브리드, 2026-10-28 최종 결정). 이유와 버린 대안은 [auth_token_storage_dual.md](../../docs/decisions/auth_token_storage_dual.md) 참고.
  - **refreshToken**: 백엔드가 로그인(`POST /api/auth/kakao/login`)·재발급(`POST /api/auth/reissue`) 응답에 `Set-Cookie`로 직접 심어주는 **httpOnly 쿠키**. FE는 이 값을 응답 body로 받지 않고, 저장/삭제도 하지 않는다 (브라우저가 자동 관리).
  - **accessToken**: 응답 **body**로 받아 `src/store/authStore.ts`(Zustand) **메모리에만** 보관한다. 쿠키·`localStorage`·`sessionStorage`에 쓰지 않는다. API 요청마다 FE가 `Authorization: Bearer` 헤더로 수동 첨부한다 — 두 토큰을 모두 쿠키에 두면 모든 요청에 쿠키가 자동 첨부돼 CSRF 공격 표면이 열리기 때문.
  - `src/utils/authCookie.ts`는 삭제 대상 (두 토큰 다 FE가 쿠키로 set/clear하지 않음).
  - ky 인스턴스(`src/lib/client.ts`)는 `credentials: "include"`가 필수 (refreshToken 쿠키 전송용).
- `proxy.ts`는 **isLoggedIn** 쿠키 **존재 여부만** 확인하고 서명/만료는 검증하지 않는다 — 배포 환경에서 refreshToken 쿠키가 `api.botem.site` host-only·`Path=/api/auth`로 좁게 scoped돼 프론트 미들웨어(`botem.site`)가 읽을 수 없어, 백엔드가 로그인·재발급 응답에 `Domain=.botem.site; Path=/`로 넓게 노출되는 별도 쿠키(`isLoggedIn`, 토큰 미포함)를 추가했다 (BOTEM-BE #73). accessToken은 메모리에 있어 만료/소실이 더 먼저 일어나므로 가드 기준으로 쓰면 로그인 상태가 살아있어도 즉시 랜딩으로 리다이렉트된다. 만료는 백엔드 401 응답 + reissue 흐름이 처리한다.
- `reissue`(토큰 재발급) 실패(401) 시 백엔드는 `isLoggedIn`을 만료시키지 않는다 — refreshToken이 서버 측에서 무효화된 경우는 프론트가 401 응답으로 직접 처리해야 한다. `isLoggedIn`은 HttpOnly가 아니라 FE가 삭제할 수 있고, `AUTH_EXPIRED` Dialog 확인 시 `src/utils/auth/clearLoggedInCookie.ts`로 host-only·상위 도메인 후보를 모두 지운 뒤 `/`로 이동한다(안 지우면 proxy가 `/`→`/home`으로 되돌린다). 5xx·timeout 등 일시 장애(`REISSUE_UNAVAILABLE`)는 인증 거부가 아니므로 로그아웃하지 않는다.
- 비로그인 상태에서는 랜딩(`/`)과 `/auth/*`(로그인 진행 중 페이지)만 접근 가능하고, `(afterLogin)/home` 등은 가드된다. `/auth/*`는 토큰 유무와 무관하게 항상 접근 가능해야 하므로 `proxy.ts`의 matcher에 넣지 않는다 — 라우트 가드를 우회하는 예외 경로를 임의로 늘리지 말 것.
- 로그아웃 시 FE가 **refreshToken**(HttpOnly) 쿠키를 지울 수 없으므로 백엔드 로그아웃 API(쿠키 만료용 `Set-Cookie`)가 필요 — 아직 백엔드에 요청 전.

## 참고

- 인증/세션 모델 · 환경변수 → BOTEM-PLAN의 `PL/docs` (탐색 규칙은 [CLAUDE.md](../../CLAUDE.md) 「읽기 규칙」 참고)
- 그렇게 정한 근거 → [docs/decisions/README.md](../../docs/decisions/README.md)
- 구현 패턴 → [docs/learnings/README.md](../../docs/learnings/README.md)
