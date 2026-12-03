# 토큰 재발급 실패 시 무반응·Dialog 지연·로그아웃 오인 처리

- 분류: 트러블슈팅
- 날짜: 2026-11-15
- 관련: 이슈 #111, 브랜치 `fix/111-token-reissue-failure-handling`, [client.ts](../../src/apis/client.ts), [queryClient.ts](../../src/lib/queryClient.ts), [errorMessages.ts](../../src/constants/errorMessages.ts), [clearLoggedInCookie.ts](../../src/utils/auth/clearLoggedInCookie.ts), [global_error_message_mapping.md](../decisions/global_error_message_mapping.md), [auth_token_storage_dual.md](../decisions/auth_token_storage_dual.md)

## 문제 상황

모바일(iOS Safari)에서 앱에 복귀한 뒤 새로고침 등으로 메모리의 accessToken이 비면, 화면이 약 10초간 아무 반응이 없다가 "인증이 만료되었습니다" Dialog가 뜨는 증상이 있었다. Dialog를 확인해도 화면이 이동하지 않았고, 시간이 지나면 같은 Dialog가 다시 떴다. 주소창에 `/`를 직접 입력하면 랜딩이 아니라 `/home`으로 되돌아왔다. 또한 reissue가 일시적인 서버 오류(5xx)나 timeout으로 실패해도 인증이 거부된 것과 똑같이 `AUTH_EXPIRED`(= 로그아웃성 안내)로 처리되었다.

## 과정

사용자가 Safari + MSW로 `MOCK_REISSUE_SCENARIO` 시나리오를 바꿔 가며 측정했다. Safari Network 탭에는 MSW 응답이 보이지 않아 콘솔의 `[MSW]` 로그로 횟수와 시각을 확인했다. 백엔드 레포(`BOTEM-BE`)의 쿠키 발급 코드는 `gh`로 직접 열람했다.

확정한 원인:

1. **재시도 누적 (1-a)**: `QueryClient`에 `defaultOptions.queries.retry`가 없어 기본값(3회 재시도, 총 4회)이 적용됐다. `AUTH_EXPIRED`처럼 재시도해도 소용없는 에러까지 4번 요청해 Dialog가 약 7초 늦게 떴다.
2. **timeout 반복 (1-b)**: reissue가 timeout이면 한 번에 10초를 기다리고, 위 재시도가 겹쳐 최대 약 50초 걸렸다.
3. **5xx도 `AUTH_EXPIRED` (1-c)**: `reissueOrThrow`가 실패 원인을 가리지 않고 전부 `AUTH_EXPIRED`로 바꿔, refreshToken이 유효해도 일시 장애를 로그아웃으로 오인했다.
4. **이동 없음 (2-a)**: Dialog 확인 뒤 이어지는 동작(화면 이동)이 없었다.
5. **`/` → `/home` 복귀 (2-b)**: BE의 `POST /api/auth/reissue`는 쿠키가 없거나 무효여도 `BusinessException(INVALID_TOKEN)`만 던지고 쿠키 만료용 `Set-Cookie`를 내려주지 않는다(쿠키 만료는 `/api/auth/logout`에서만). 그래서 `isLoggedIn` 쿠키가 남아 `proxy.ts`가 계속 로그인 상태로 보고 `/`를 `/home`으로 보냈다.
6. **Dialog 반복 (2-c)**: 현상만 확인했고 트리거는 코드로 확정하지 못했다. 가설은 `useMyProfileQuery`가 `staleTime: Infinity`여도, 에러 상태의 쿼리에 새 구독자가 붙으면 `retryOnMount`(기본 true)로 재요청된다는 것이다. 프로필 쿼리는 `(afterLogin)/layout.tsx`, `HomeFundingTab`, 각종 시트 등 여러 곳에서 호출된다.

측정 중 확인한 것:

- 홈 화면 쿼리 다수는 `skipGlobalError: true`라 Dialog가 아니라 화면 자체 에러 UI만 뜬다. Dialog 경로 재현은 `skipGlobalError`가 없는 `useMyProfileQuery` 기준으로 했다.
- BE의 `isLoggedIn` 쿠키는 HttpOnly가 아니라 JS로 삭제할 수 있다(Secure, SameSite=Lax, Path=`/`, Domain은 `auth-cookie.domain` 설정값, 미지정 시 host-only). refreshToken은 HttpOnly, Path=`/api/auth`, host-only다.

검토했다가 버린 대안:

- **BE가 reissue 실패 시 쿠키를 만료시키도록 요청**: 근본적이지만 BE 변경과 배포 조율이 필요하다. 사용자가 FE에서 `document.cookie`로 삭제하는 방식으로 확정했다.
- **Domain을 환경변수로 받아 삭제**: 신규 환경변수가 필요하고 환경별로 틀어질 수 있어 버렸다. 대신 `hostname`에서 상위 도메인 후보를 계산해 모두 삭제한다.
- **timeout 값 조정**: 50초의 주원인은 timeout 자체가 아니라 재시도 누적이라, 기본 10초는 그대로 두었다.

## 해결

- **인증 거부와 일시 장애 구분** ([client.ts](../../src/apis/client.ts)): reissue 응답이 5xx이거나 timeout·네트워크 오류면 `REISSUE_UNAVAILABLE`로 분류해 1회만 재시도한다. 그래도 실패하면 accessToken을 지우지 않고 그대로 던진다. 401/403 등 인증 거부는 기존처럼 `AUTH_EXPIRED` + accessToken 삭제다.
- **재시도 제외** ([queryClient.ts](../../src/lib/queryClient.ts)): `defaultOptions.queries.retry`에서 `AUTH_EXPIRED`·`REISSUE_UNAVAILABLE`은 재시도하지 않는다. 그 외 에러는 기존처럼 최대 3회다.
- **Dialog 확인 시 정리 후 이동** (`showGlobalErrorDialog`): `AUTH_EXPIRED`만 확인을 누르면 accessToken 삭제 → `clearLoggedInCookie()` → `window.location.replace("/")`를 실행한다. 전체 리로드라 메모리 상태도 함께 초기화된다. `REISSUE_UNAVAILABLE`은 이동 없이 안내만 한다.
- **쿠키 삭제 유틸** ([clearLoggedInCookie.ts](../../src/utils/auth/clearLoggedInCookie.ts)): host-only와 상위 도메인 후보(예: `app.botem.site` → host-only, `app.botem.site`, `botem.site`)에 `Max-Age=0; Path=/`를 각각 쓴다. https일 때만 `Secure`를 붙이고(Secure 쿠키는 비보안 쿠키로 덮어쓸 수 없다), TLD 단독 도메인과 단일 레이블 호스트(localhost)는 후보에서 뺀다.
- **문구·문서**: `REISSUE_UNAVAILABLE` 안내 문구("일시적인 문제로 로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해주세요.")를 추가하고, 에러 매핑·라우트 가드 결정·security 규칙 문서를 갱신했다.
- **테스트**: `client.test.ts`(401/403은 `AUTH_EXPIRED`, 5xx·네트워크 오류는 재시도 후 `REISSUE_UNAVAILABLE`이고 accessToken 유지, 재시도 성공 시 정상 완료), `queryClient.test.ts`(확인 시 정리·이동, 일시 장애는 이동 없음, 두 코드 재시도 제외), `clearLoggedInCookie.test.ts`. 수정 전에는 일시 장애 3건이 실패하는 것을 먼저 확인했다.

## 개선 결과

| 지표                                         | 개선 전                                                                         | 개선 후                                                             | 측정 도구                |
| -------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------ |
| reissue 401 시 요청 횟수 / Dialog까지 시간   | reissue 4회·fundings 4회 / 약 7초 (profile 경로도 각 4회)                       | 미측정 (사용자가 동일 시나리오에서 정상 동작을 확인)                | Safari 콘솔 `[MSW]` 로그 |
| reissue timeout 시 요청 횟수 / 종료까지 시간 | 4회(전부 timeout) / 약 50초                                                     | 미측정 (사용자가 동일 시나리오에서 정상 동작을 확인)                | Safari 콘솔 `[MSW]` 로그 |
| reissue 5xx 시 처리                          | 4회(전부 `COMMON_500`) / 약 7초 / 로그아웃성 `AUTH_EXPIRED`                     | 미측정 (사용자가 로그아웃 없이 안내되는 동작을 확인)                | Safari 콘솔 `[MSW]` 로그 |
| Dialog 확인 후 이동                          | 이동 없음, 약 7초 뒤 Dialog 재표시, `/` 입력 시 `/home` 복귀, `isLoggedIn` 잔존 | 미측정 (사용자가 정상 동작을 확인)                                  | 수동 확인                |
| 단위 테스트                                  | 일시 장애 케이스 3건 실패                                                       | `src/apis`·`src/lib`·`src/utils/auth`·`src/hooks` 30파일 108건 통과 | Vitest                   |

측정 조건: Safari + MSW(`MOCK_REISSUE_SCENARIO`를 `REJECTED_401`/`TIMEOUT`/`SERVER_ERROR`로 전환), 새로고침으로 accessToken이 비는 상황. 개선 후는 사용자가 세 시나리오를 모두 확인하고 문제없다고 했으나 횟수·시간은 기록하지 않았다. **iOS Safari 실기기(Web Inspector)는 미측정**이다. 실제 증상(약 10초 무반응)은 MSW 값(401 약 7초, timeout 약 50초)과 정확히 일치하지 않아, 실기기에서 reissue가 느리게 401을 받고 재시도가 겹쳤을 가능성이 있다.

후속 측정: 같은 시나리오에서 Safari 콘솔 `[MSW]` 로그로 reissue·profile 요청 횟수와 Dialog까지의 시간을 기록하고(기대값: `AUTH_EXPIRED`는 요청 1회, 일시 장애는 reissue 최대 2회), iOS Safari 실기기는 Web Inspector로 복귀 직후 reissue가 빠른 401인지 10초 timeout인지 확인한다. 이 문서와 [reload_token_reissue_before_first_request.md](reload_token_reissue_before_first_request.md)는 같은 reissue 흐름의 다른 문제(실패 처리 / 새로고침 직후 선제 재발급)다.

## 남은 한계

- **Dialog 반복(2-c)의 트리거는 미확정**: `AUTH_EXPIRED`는 이제 확인 시 전체 리로드로 이동해 대부분 사라질 것으로 본다. `REISSUE_UNAVAILABLE`은 이동하지 않으므로 에러 상태의 프로필 쿼리에 구독자가 새로 붙으면(`retryOnMount`) 재요청되어 Dialog가 다시 뜰 수 있다는 가설이 남아 있다.
- **refreshToken rotate 위험 (1-d)**: reissue가 refreshToken을 교체하므로, 응답이 유실된 뒤 재시도하면 이미 교체된 토큰으로 요청해 일시 장애가 실제 로그아웃으로 번질 수 있다. 코드 분석상의 위험이며 MSW로는 검증하지 못했다. 재시도를 1회로 제한해 영향을 줄였다.
- **`skipGlobalError: true` 쿼리**: 홈 쿼리 다수는 `AUTH_EXPIRED`여도 Dialog가 뜨지 않아 쿠키 정리·이동이 일어나지 않는다. 이번 범위에서는 손대지 않았다.
- **쿠키 삭제 범위**: `isLoggedIn`은 Secure라 https(운영) 기준이다. localhost(BFF/host-only)는 동작이 다를 수 있다. Domain을 알 수 없어 상위 도메인 후보를 모두 시도하므로, BE가 정확한 Domain을 바꾸면 후보 계산이 맞는지 다시 확인해야 한다.
- 근본적으로는 BE가 reissue 실패 시 `isLoggedIn` 만료 `Set-Cookie`를 내려주면 FE 삭제 로직이 필요 없어진다.
