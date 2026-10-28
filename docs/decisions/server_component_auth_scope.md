# 서버 컴포넌트(server.ts)에서 인증된 GET을 지원하면 안 되나

> 작성일: 2026-10-28

## 맥락

`src/apis/server.ts`(서버 컴포넌트용 ky 인스턴스)를 만들며 참고한 GLIT 레포(`2026-KUSITMS-GLIT-FRONT`)의 `server.ts`는 `next/headers`의 `cookies()`로 accessToken·refreshToken을 둘 다 쿠키에서 읽어 `Authorization` 헤더에 붙인다.

하지만 [auth_token_storage_dual.md](auth_token_storage_dual.md) 결정에 따라 이 프로젝트는 accessToken을 어떤 쿠키에도 쓰지 않고 Zustand(브라우저 메모리)에만 둔다. 서버 컴포넌트는 브라우저 JS 메모리에 접근할 수 없으므로 GLIT 코드를 그대로 포팅하면 accessToken을 읽을 쿠키 자체가 없어 인증 헤더가 항상 비게 된다.

대안으로 "매 서버 컴포넌트 렌더마다 refreshToken 쿠키로 `/api/auth/reissue`를 호출해 accessToken을 새로 받는" 방식을 검토했으나, 치명적인 제약과 충돌한다:

- 백엔드의 `/api/auth/reissue`는 호출마다 refreshToken도 rotate해서 새 값을 `Set-Cookie`로 내려준다.
- Next.js의 Server Component는 `cookies()`로 쿠키를 **읽기만** 가능하고, 응답에 `Set-Cookie`를 쓸 수 없다(Route Handler/Server Action/Middleware만 가능).
- 따라서 서버 컴포넌트가 reissue를 호출하면 백엔드는 refreshToken을 무효화하고 새 값을 내려주지만, 그 새 값을 브라우저에 전달할 방법이 없다. 브라우저는 이미 무효화된 refreshToken 쿠키를 계속 들고 있다가, 다음에 클라이언트(`client.ts`)가 401로 reissue를 시도할 때 실패해 사용자가 의도치 않게 로그아웃된다.

## 결정

지금은 `server.ts`가 **인증이 필요 없는 공개 GET만** 지원한다. accessToken/reissue 관련 로직을 전혀 넣지 않는다. 인증이 필요한 조회는 전부 클라이언트 컴포넌트에서 `src/apis/client.ts`(`clientApi`)로 처리한다.

## 근거

- HANDOFF 기준 현재 페이지(랜딩/콜백/프로필/first-wish/main) 중 서버 컴포넌트에서 인증된 데이터를 조회해야 하는 요구가 없다 — 지금 reissue 로직을 넣는 건 YAGNI.
- 위 "매 요청 reissue" 방식은 refreshToken rotation과 Server Component의 Set-Cookie 제약이 충돌해 안전하지 않다 — 지금 구현해도 버그가 된다.

## 버린 대안

- **GLIT 방식 그대로 포팅(쿠키에서 accessToken 읽기)** — 이 프로젝트는 accessToken을 쿠키에 저장하지 않으므로 애초에 읽을 쿠키가 없어 기각.
- **서버 컴포넌트에서 매 요청 reissue 후 Authorization 헤더 첨부** — refreshToken rotation 후 새 값을 브라우저에 되돌려줄 방법이 없어, 클라이언트의 다음 reissue가 실패하고 로그아웃되는 버그를 만들어 기각.

## 참고: 업계는 이 트레이드오프를 어떻게 푸나 (2026-10-28 조사)

- **브라우저가 백엔드를 직접 호출하는 순수 SPA (Auth0 SPA SDK 등)**: accessToken은 메모리 보관, refreshToken은 rotation(재사용 탐지)이 기본값·권장값이다. 이 프로젝트가 채택한 방식과 동일하다.
- **SSR이 필요한 앱 (Next.js + Auth.js/NextAuth, Clerk 등)**: 대부분 BFF(Backend-for-Frontend) 패턴으로 간다 — 브라우저는 토큰 자체를 전혀 보지 않고 암호화된 세션 쿠키 하나만 가지며, Next 서버(Route Handler/Middleware)가 그 세션을 복호화해 실제 백엔드에 Authorization 헤더를 대신 붙인다. 이러면 서버 컴포넌트도 SSR 중 인증된 데이터를 조회할 수 있다.
- **그런데 BFF도 이 문서가 발견한 것과 똑같은 벽에 부딫힌다**: Server Component는 쿠키를 쓸 수 없어, SSR 도중 토큰이 refresh돼도 그 새 값을 세션에 다시 쓸 방법이 없다(Vercel 커뮤니티에 실제 보고됨). 그래서 refresh 로직은 다들 Route Handler/Server Action/Middleware로 분리해 처리한다 — "서버 컴포넌트에서 reissue 금지"라는 이 문서의 제약은 BFF로 가도 사라지지 않는다.
- **결론**: 지금 이 결정(서버 컴포넌트는 공개 GET만)은 업계 SPA 표준과 일치한다. 나중에 SSR 인증 조회가 꼭 필요해지면, 아래 「영향」의 대안(accessToken을 추가로 쿠키 발급)보다 한 단계 더 큰 전환인 **완전한 BFF(백엔드 토큰을 전부 Next 서버가 관리, 브라우저는 세션 쿠키만)** 도 검토 대상에 넣는다.
- 참고 링크:
  - [Vercel Community: Unable to update cookies in Server Components after refreshing expired access tokens](https://community.vercel.com/t/unable-to-update-cookies-in-server-components-after-refreshing-expired-access-tokens/31014)
  - [heise.de: No Chance for Token Theft — The Backend-for-Frontend Pattern](https://www.heise.de/en/background/No-Chance-for-Token-Theft-The-Backend-for-Frontend-Pattern-11045408.html?seite=2)
  - [Auth0 Docs: Use Refresh Token Rotation](https://auth0.com/docs/secure/tokens/refresh-tokens/use-refresh-token-rotation)

## 영향

- `src/apis/server.ts`는 `serverApi.get`만 제공하며 인증 헤더를 붙이지 않는다.
- 인증이 필요한 서버 사이드 조회가 실제로 필요해지면, 이 문서를 폐기하지 말고 새 결정 파일을 만들어 아래 방향부터 검토한다: accessToken을 (바디 외에) 짧은 만료의 httpOnly 쿠키로도 추가 발급해 브라우저가 우리 Next 서버로 보낼 때 자동 첨부되게 하고, 서버 컴포넌트는 그걸 읽어 전달만 한다(서버가 직접 reissue하지 않음 — rotation은 브라우저가 직접 호출하는 로그인/재발급 흐름에서만 일어나므로 Set-Cookie 전달 문제가 생기지 않음). 더 큰 전환이 필요하면 위 「참고」의 완전한 BFF도 후보다. 이 경우 백엔드 변경과 [auth_token_storage_dual.md](auth_token_storage_dual.md) 갱신이 함께 필요하다.
- 관련 파일: `src/apis/server.ts`, `src/apis/client.ts`.
