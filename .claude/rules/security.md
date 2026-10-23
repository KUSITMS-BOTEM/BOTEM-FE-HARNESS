---
description: 보안 규칙 (API 통신·환경변수 취급 시)
paths:
  - 'src/api/**'
  - '.env*'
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

- accessToken/refreshToken은 **쿠키**에 저장한다(`src/utils/authCookie.ts`). `src/proxy.ts`가 서버에서 돌아 `localStorage`/`sessionStorage`를 읽을 수 없기 때문이다.
- 쿠키는 클라이언트에서 `document.cookie`로 직접 쓰는 **non-httpOnly, 평문**이다. XSS에 노출되는 선택이며, 이유와 버린 대안은 [auth_token_storage_dual.md](../../docs/decisions/auth_token_storage_dual.md) 참고.
- `proxy.ts`는 **refreshToken** 쿠키 **존재 여부만** 확인하고 서명/만료는 검증하지 않는다 — accessToken 쿠키는 만료되면 먼저 사라지므로 가드 기준으로 쓰면 refreshToken이 살아있어도 즉시 랜딩으로 리다이렉트된다. 만료는 백엔드 401 응답 + reissue 흐름이 처리한다.
- 비로그인 상태에서는 랜딩(`/`)과 `/auth/*`(로그인 진행 중 페이지)만 접근 가능하고, `(afterLogin)/main` 등은 가드된다. `/auth/*`는 토큰 유무와 무관하게 항상 접근 가능해야 하므로 `proxy.ts`의 matcher에 넣지 않는다 — 라우트 가드를 우회하는 예외 경로를 임의로 늘리지 말 것.
- XSS 우려가 커지면 Route Handler 경유 httpOnly 쿠키로 교체할 것 — 그 전까지 이 저장 방식을 임의로 바꾸지 말 것.

## 참고

- 인증/세션 모델 · 환경변수 → BOTEM-PLAN의 `PL/docs` (탐색 규칙은 [CLAUDE.md](../../CLAUDE.md) 「읽기 규칙」 참고)
- 그렇게 정한 근거 → [docs/decisions/README.md](../../docs/decisions/README.md)
- 구현 패턴 → [docs/learnings/README.md](../../docs/learnings/README.md)
