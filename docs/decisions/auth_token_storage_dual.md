# 인증 토큰 저장 — refreshToken은 httpOnly 쿠키, accessToken은 메모리 (하이브리드)

> 작성일: 2026-10-23
> 갱신일: 2026-10-28 (1차) — 저장 방식을 non-httpOnly 평문 쿠키에서 "토큰 둘 다 httpOnly"로 변경 (백엔드와 합의)
> 갱신일: 2026-10-28 (2차) — "토큰 둘 다 httpOnly"를 **하이브리드(refreshToken만 httpOnly, accessToken은 메모리)**로 재조정 — 이 문서가 최종 버전
> 갱신일: 2026-11-03 (3차) — [auth_bff_local_dev.md](auth_bff_local_dev.md) 작성 과정에서 "Next 서버가 토큰을 전부 커스터디하는 풀 BFF"가 다시 거론돼 재검토 — 기각, 하이브리드 유지로 재확인

## 맥락

카카오 로그인 플로우에서 `src/proxy.ts`(구 middleware)가 쿠키 유무로 `/` ↔ `/main` 라우트를 가드한다. proxy는 서버에서 실행돼 `localStorage`/`sessionStorage`를 읽을 수 없고 쿠키만 읽을 수 있다.

최초 설계 시점(2026-10-23)에는 백엔드 로그인/재발급 API가 `accessToken`/`refreshToken`을 응답 **body**로만 내려주는 구조였다. 이 전제에서는 클라이언트 JS가 토큰 문자열을 직접 쥐고 있어야 쿠키에 쓸 수 있어, httpOnly가 불가능하다고 판단해 non-httpOnly 평문 쿠키로 결정했다.

2026-10-28 백엔드와의 1차 회의에서 **백엔드가 로그인/재발급 응답에 `Set-Cookie`로 토큰을 직접 심어주는 방식으로 바꿔주기로 확정**했다. 이때는 accessToken·refreshToken **둘 다** httpOnly로 가는 것으로 정리했었다.

이후 같은 날 재검토하며 "둘 다 httpOnly"의 숨은 비용을 발견했다: 쿠키는 브라우저가 **모든 요청에 자동으로** 첨부하므로, 악의적인 사이트가 피해자 브라우저를 통해 우리 API에 요청을 위조해 보낼 수 있다(CSRF). 이걸 안전하게 막으려면 CSRF 토큰 체계를 별도로 구축해야 하는데, 지금 일정(MVP)에서는 과한 투자다. 그래서 **refreshToken만 httpOnly 쿠키로 격리하고, accessToken은 `Authorization` 헤더로 수동 첨부하는 하이브리드**로 최종 조정했다. `Authorization` 헤더는 브라우저가 자동으로 붙이는 게 아니라 FE 코드가 JS로 직접 설정해야 하므로, 악의적인 사이트가 그 헤더값을 알지 못하는 한 위조할 수 없다 — API 호출 경로의 CSRF 위험이 사실상 사라진다.

**참고(반면교사)**: `2026-KUSITMS-GLIT-FRONT` 레포의 구현을 참고 자료로 확인했는데, 그 레포는 accessToken을 Zustand 상태뿐 아니라 **평문 `document.cookie`에도** 저장하고 있었다(모든 환경, 2시간 max-age). 이러면 accessToken도 결국 JS가 읽을 수 있는 쿠키로 남아 XSS 노출 문제가 그대로 생긴다. 이 프로젝트는 그 방식을 따르지 않고, accessToken을 **어떤 쿠키에도 쓰지 않고 Zustand 메모리에만** 둔다.

## 결정

- **refreshToken**: 백엔드가 로그인(`POST /api/auth/kakao/login`)·재발급(`POST /api/auth/reissue`) 응답에 `Set-Cookie`로 **httpOnly** 쿠키를 직접 설정한다. FE는 이 값을 응답 body로 받지 않고, 존재 자체를 알 필요도 없다(읽을 수 없으니).
- **accessToken**: 응답 **body**로 받아 FE가 **Zustand 스토어(메모리)에만** 보관한다. 쿠키(`document.cookie`)에도, `localStorage`/`sessionStorage`에도 쓰지 않는다. 탭을 새로고침하면 사라지며, 이 경우 refreshToken(httpOnly 쿠키, 브라우저가 자동 전송)으로 즉시 재발급받아 복구한다.
- API 호출 시 accessToken은 FE가 `Authorization: Bearer <accessToken>` 헤더로 수동 첨부한다. 쿠키처럼 브라우저가 자동으로 붙이지 않는다.
- `src/utils/authCookie.ts`는 삭제한다(두 토큰 다 FE가 쿠키로 set/clear하지 않으므로 무의미).

## 근거

- httpOnly 쿠키는 `Set-Cookie` 응답 헤더로만 설정 가능해 브라우저 JS로 쓸 수 없다. **중요 정정(1차 갱신에서 발견)**: 이게 "Next Route Handler로 모든 요청을 중계해야 한다(BFF)"를 의미하진 않는다 — 백엔드가 **자신에게 온 요청의 응답**에 `Set-Cookie`를 직접 실어주면, 브라우저가 그 origin에 쿠키를 저장한다. FE가 할 일은 ky 요청에 `credentials: "include"`를 설정하는 것뿐이다. (이 서술은 프론트·백엔드가 same-site인 **프로덕션** 전제에서만 유효하다. 로컬 개발(`localhost`)은 다른 site라 예외이며, 그 경우는 [auth_bff_local_dev.md](auth_bff_local_dev.md) 참고.)
- **왜 accessToken까지 httpOnly로 안 가는가 (2차 갱신 핵심)**: 두 토큰을 모두 쿠키에 두면 모든 API 요청에 쿠키가 자동 동봉되어 CSRF 공격 표면이 열린다. accessToken을 헤더로 수동 첨부하면 이 표면이 사실상 닫힌다. refreshToken은 재발급 엔드포인트 하나에만 쓰이고 그 응답은 CORS상 공격자 사이트가 읽을 수 없어 CSRF로 얻을 실익이 없으므로, 위험이 큰 토큰(7일)만 httpOnly로 격리하는 것으로 충분하다.
- FE-BE가 서로 다른 origin이면 쿠키 전달에 CORS의 `Access-Control-Allow-Credentials: true`(응답 origin을 명시, 와일드카드 불가)와 쿠키 속성 `SameSite=None; Secure`가 필요하다 — 백엔드 쪽 설정이 선행돼야 함.
- 토큰이 이미 백엔드가 발급한 서명된 JWT이므로 클라이언트에서 추가로 암호화해 저장할 실익이 없다는 점은 그대로 유효하다.
- `proxy.ts`는 쿠키 **존재 여부만** 확인하고 서명/만료는 검증하지 않는다는 원칙도 그대로 유효하다 — 만료 처리는 백엔드 401 응답 + reissue 흐름이 담당.

## 라우트 가드 기준: accessToken이 아닌 refreshToken

이 부분은 하이브리드 전환과 무관하게 그대로 유지한다.

accessToken은 API 호출마다 쓰는 단명 토큰(60분)이고, refreshToken(7일)이 "로그인 세션을 유지하는가"를 판단하는 기준이다. `proxy.ts`가 accessToken으로 가드하면, 60분 뒤 accessToken이 메모리에서 사라지는 순간(또는 만료되는 순간) refreshToken이 멀쩡히 살아있어도 즉시 `/`로 리다이렉트해버려 "accessToken 만료 → API 401 → refreshToken으로 재발급"이라는 의도한 흐름을 타지 못한다.

**결정(갱신)**: 아래 원안은 refreshToken 쿠키 기준이었으나, refreshToken이 `Path=/api/auth`·host-only라 proxy가 읽을 수 없어 현재는 백엔드가 별도로 내려주는 **`isLoggedIn` 쿠키(HttpOnly 아님, 토큰 미포함)** 존재 여부로 가드한다(BOTEM-BE #73). "세션 유지 여부를 기준으로 가드한다"는 취지는 동일하다.

**원안**: `proxy.ts`는 **refreshToken 쿠키 존재 여부**로 가드한다. 서버 미들웨어는 httpOnly 쿠키도 읽을 수 있어 이 가드는 하이브리드 전환 후에도 그대로 동작한다. 쿠키 수명 자체는 백엔드가 `Set-Cookie`의 `Max-Age`로 책임지므로, FE가 임의로 max-age를 맞출 필요도 없다.

## 버린 대안

- **localStorage/sessionStorage** — proxy.ts가 서버에서 돌아 읽을 수 없어 기각.
- ~~**non-httpOnly 평문 쿠키 (FE가 `document.cookie`로 직접 set/clear, 토큰 둘 다)**~~ — 2026-10-23에 채택했던 최초 방식. 백엔드가 body로만 토큰을 주는 전제에서는 불가피했으나, 백엔드가 httpOnly Set-Cookie를 지원하기로 하면서 폐기.
- ~~**토큰 둘 다 httpOnly 쿠키**~~ — 2026-10-28 1차 갱신에서 채택했던 방식. CSRF 공격 표면이 열리고 이를 막으려면 별도 CSRF 토큰 체계가 필요해, 그 투자 없이는 안전하지 않다고 판단해 하이브리드로 재조정하며 폐기.
- **accessToken을 쿠키에도 같이 저장 (GLIT 방식)** — 새로고침 후 복원이 쉬워지지만, 결국 JS가 읽을 수 있는 쿠키라 XSS 노출 문제가 accessToken에도 그대로 생긴다. 메모리 전용으로 유지하고, 복원은 refreshToken 재발급으로 처리하기로 하며 기각.
- **클라이언트 측 쿠키 값 암호화** — 토큰이 이미 서명된 JWT라 중복 보호이고, 키 관리 부담만 늘어 기각.
- **(3차 갱신, 2026-11-03) Next 서버가 BFF로 토큰을 전부 커스터디하는 구조** — 브라우저에는 토큰을 아예 주지 않고 Next 서버가 세션으로 들고 있다가 모든 API 요청에 대신 `Authorization` 헤더를 붙여주는 방식. 재검토했지만 기각:
  - **ambient auth가 XSS 피해를 줄이지 않는다** — 지금은 공격자가 accessToken을 읽어야 위조 요청을 만들 수 있지만, 쿠키 기반 ambient auth에서는 그냥 `fetch`만 쏴도 쿠키가 자동 첨부돼 인증된 요청이 나간다. 토큰 탈취는 막아도 XSS 발생 시의 피해 범위는 줄지 않고, 오히려 공격이 더 쉬워진다.
  - **CSRF 표면이 전체 API로 확대된다** — 이 문서가 애초에 피하려 한 지점(「왜 accessToken까지 httpOnly로 안 가는가」)을 그대로 다시 열게 된다. 막으려면 CSRF 토큰 체계가 또 필요하다.
  - **Vercel 서버리스 환경과 맞지 않는다** — 함수가 요청마다 새로 뜨는 구조라 서버 메모리에 세션을 못 두고, Redis 등 외부 세션 스토어를 새로 도입해야 한다. 그 자체가 새로운 공격 표면이자 이번 일정에 없는 인프라 비용.

## 영향

- `src/utils/authCookie.ts`와 그 테스트는 삭제한다.
- `src/store/authStore.ts`(Zustand, 신규)가 accessToken을 메모리에 보관한다. refreshToken 값은 FE 상태에 두지 않는다(httpOnly라 어차피 못 읽음).
- FE의 ky 인스턴스(`src/lib/client.ts`)는 `credentials: "include"`를 기본 옵션으로 설정하고, `beforeRequest`에서 accessToken을 `Authorization` 헤더로 첨부하며, 401 응답 시 재발급 후 원요청을 재시도하는 인터셉터를 둔다.
- `authService.postKakaoLogin` 응답 바디에는 accessToken만 있다고 가정한다(실제 스키마는 배포 후 재확인). `authService.postReissue`는 body 없이 호출한다 — refreshToken은 쿠키로 자동 전송되므로 `ReissueRequest`의 body 필드도 백엔드 쪽에서 제거/옵셔널화돼야 한다.
- `src/proxy.ts`는 (원안 refreshToken → 현재 `isLoggedIn`) 쿠키 존재 여부만으로 가드하고, 서명/만료 검증을 추가하지 않는다. accessToken 존재 여부로 바꾸지 말 것.
- 새로고침 시 accessToken이 메모리에서 사라지므로, 앱 진입 시 선제적으로 재발급을 시도하는 부트스트랩이 필요할 수 있다(구현 세션에서 `proxy.ts`의 서버 가드와 중복되지 않게 설계).
  - (2026-12-01 구현) `(afterLogin)` 레이아웃이 렌더 중 `markSessionStarted()`로 표시하고, `client.ts`의 `beforeRequest`가 토큰이 없으면 첫 요청 전에 재발급을 기다린다. 게스트 화면과 로그아웃 뒤(`signedOut`)에는 하지 않는다. 경위와 수치는 [reload_token_reissue_before_first_request.md](../troubleShootings/reload_token_reissue_before_first_request.md).
- 로그아웃 시 FE가 refreshToken 쿠키를 지울 수 없으므로, 백엔드에 로그아웃 API(쿠키를 만료시키는 `Set-Cookie` 응답)가 필요하다 — 아직 백엔드에 요청 전.
- 관련 파일: `src/proxy.ts`, `src/store/authStore.ts`, `src/lib/client.ts`. (`src/utils/authCookie.ts`는 삭제 대상이라 더 이상 관련 파일 아님)
- `.claude/rules/security.md` 「인증 토큰」 섹션에 이 갱신을 반영.
