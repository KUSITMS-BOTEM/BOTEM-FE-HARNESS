# 인증 토큰을 백엔드가 httpOnly 쿠키로 직접 심어줌

> 작성일: 2026-10-23
> 갱신일: 2026-10-28 — 저장 방식을 non-httpOnly 평문 쿠키에서 httpOnly로 변경 (백엔드와 합의)

## 맥락

카카오 로그인 플로우에서 `src/proxy.ts`(구 middleware)가 쿠키 유무로 `/` ↔ `/main` 라우트를 가드한다. proxy는 서버에서 실행돼 `localStorage`/`sessionStorage`를 읽을 수 없고 쿠키만 읽을 수 있다.

최초 설계 시점(2026-10-23)에는 백엔드 로그인/재발급 API가 `accessToken`/`refreshToken`을 응답 **body**로만 내려주는 구조였다. 이 전제에서는 클라이언트 JS가 토큰 문자열을 직접 쥐고 있어야 쿠키에 쓸 수 있어, httpOnly가 불가능하다고 판단해 non-httpOnly 평문 쿠키로 결정했다.

2026-10-28 백엔드와의 회의에서 **백엔드가 로그인/재발급 응답에 `Set-Cookie`로 토큰을 직접 심어주는 방식으로 바꿔주기로 확정**했다 (배포는 다음 주). 이 변경으로 애초에 httpOnly를 막던 전제 자체가 사라져 결정을 뒤집는다.

## 결정

accessToken/refreshToken을 **쿠키**에 저장하는 것은 유지한다. 다만 **백엔드가 로그인(`POST /api/auth/kakao/login`)·재발급(`POST /api/auth/reissue`) 응답에 `Set-Cookie`로 httpOnly 쿠키를 직접 설정**한다. FE는 토큰 값을 응답 body로 받지 않고, 직접 저장/삭제하지도 않는다 — `src/utils/authCookie.ts`는 삭제한다.

## 근거

- httpOnly 쿠키는 `Set-Cookie` 응답 헤더로만 설정 가능해 브라우저 JS로 쓸 수 없다. **중요 정정**: 이게 "Next Route Handler로 모든 요청을 중계해야 한다(BFF)"를 의미하진 않는다 — 백엔드가 **자신에게 온 요청의 응답**에 `Set-Cookie`를 직접 실어주면, 브라우저가 그 origin에 쿠키를 저장한다. FE가 할 일은 ky 요청에 `credentials: "include"`를 설정하는 것뿐이다. (과거 2026-10-23 버전은 이 점을 놓치고 BFF가 필요하다고 잘못 판단해 httpOnly를 기각했었다.)
- FE-BE가 서로 다른 origin이면 쿠키 전달에 CORS의 `Access-Control-Allow-Credentials: true`(응답 origin을 명시, 와일드카드 불가)와 쿠키 속성 `SameSite=None; Secure`가 필요하다 — 백엔드 쪽 설정이 선행돼야 함.
- 토큰이 이미 백엔드가 발급한 서명된 JWT이므로 클라이언트에서 추가로 암호화해 저장할 실익이 없다는 점은 그대로 유효하다.
- `proxy.ts`는 쿠키 **존재 여부만** 확인하고 서명/만료는 검증하지 않는다는 원칙도 그대로 유효하다 — 만료 처리는 백엔드 401 응답 + reissue 흐름이 담당.

## 라우트 가드 기준: accessToken이 아닌 refreshToken

이 부분은 httpOnly 전환과 무관하게 그대로 유지한다.

accessToken은 API 호출마다 쓰는 단명 토큰(60분)이고, refreshToken(7일)이 "로그인 세션을 유지하는가"를 판단하는 기준이다. `proxy.ts`가 accessToken 쿠키 존재 여부로 가드하면, 60분 뒤 accessToken 쿠키가 만료되는 순간 refreshToken이 멀쩡히 살아있어도 proxy가 즉시 `/`로 리다이렉트해버려 "accessToken 만료 → API 401 → refreshToken으로 재발급"이라는 의도한 흐름을 타지 못한다.

**결정**: `proxy.ts`는 accessToken이 아니라 **refreshToken 쿠키 존재 여부**로 가드한다. (쿠키 수명 자체는 이제 백엔드가 `Set-Cookie`의 `Max-Age`로 직접 책임지므로, FE가 임의로 max-age를 맞출 필요도 없어졌다 — 배포 후 백엔드가 설정한 실제 값 확인 필요.)

## 버린 대안

- **localStorage/sessionStorage** — proxy.ts가 서버에서 돌아 읽을 수 없어 기각.
- ~~**non-httpOnly 평문 쿠키 (FE가 `document.cookie`로 직접 set/clear)**~~ — 2026-10-23에 채택했던 방식. 백엔드가 body로만 토큰을 주는 전제에서는 불가피했으나, 2026-10-28 백엔드가 httpOnly Set-Cookie 방식으로 바뀌기로 하면서 더 안전한 대안이 생겨 폐기.
- **클라이언트 측 쿠키 값 암호화** — 토큰이 이미 서명된 JWT라 중복 보호이고, 키 관리 부담만 늘어 기각.

## 영향

- `src/utils/authCookie.ts`와 그 테스트는 삭제한다. httpOnly 쿠키는 FE가 set/clear할 수 없다.
- FE의 ky 인스턴스는 `credentials: "include"`를 기본 옵션으로 설정해야 한다 — 없으면 브라우저가 쿠키를 보내지 않아 인증이 동작하지 않는다.
- `authService.postKakaoLogin`/`postReissue` 응답 바디에는 토큰이 없다고 가정한다 (실제 스키마는 배포 후 재확인).
- `src/proxy.ts`는 **refreshToken** 쿠키 존재 여부만으로 가드하고, 서명/만료 검증을 추가하지 않는다. accessToken 쿠키 존재 여부로 바꾸지 말 것.
- 로그아웃 시 쿠키를 FE가 지울 수 없으므로, 백엔드에 로그아웃 API(쿠키를 만료시키는 `Set-Cookie` 응답)가 필요하다 — 2026-10-28 기준 백엔드에 아직 요청 전, 다음 회의에서 같이 요청할 것.
- 관련 파일: `src/proxy.ts`. (`src/utils/authCookie.ts`는 삭제 대상이라 더 이상 관련 파일 아님)
- `.claude/rules/security.md` 「인증 토큰」 섹션에 이 갱신을 반영.
