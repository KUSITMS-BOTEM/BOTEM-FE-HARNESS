# 인앱 브라우저에서 인증이 만료된 뒤 로그인하면 공유 화면 대신 /home으로 가던 문제

- 분류: 트러블슈팅
- 날짜: 2026-11-23
- 관련: 이슈 #210, 브랜치 `fix/210-deploy-qa-fixes`, 커밋 582ba5b, `src/lib/queryClient.ts`, `src/app/page.tsx`, `src/utils/auth/loginReturnPathStorage.ts`

## 문제 상황

아이폰 카카오톡 인앱에서 `share/[shareKey]` → '보태러 가기' → 로그인을 했는데 공유 화면으로 돌아오지 않고 `/home`으로 갔다. 팀원 확인으로 `AUTH_004` 다이얼로그는 없었고(OAuth state 통과), 다른 브라우저에서 여러 번 로그인해 인앱 세션이 만료된 상태였다.

## 과정

실기기에서 재현하지 못해 코드로 경로를 추적했다(추정).

1. 인앱에 `isLoggedIn` 쿠키는 남아 있고 refreshToken만 만료돼, share가 회원으로 진입한다.
2. 데이터 조회가 `AUTH_EXPIRED`로 실패하면 `redirectToLanding`이 경로를 저장하지 않고 `/`로 보낸다.
3. 랜딩 로그인 버튼이 `handleKakaoLoginClick(mutate)`를 returnPath 없이 호출해, 기존 저장값까지 지운다.
4. 콜백은 복귀 경로가 없으니 `/home`으로 보낸다.

"인앱에서 OAuth 왕복 중 sessionStorage가 유실된다"는 가설은 `AUTH_004`가 없다는 단서와 맞지 않아 버렸다.

## 해결

- `redirectToLanding`이 현재 경로가 `/share/*`면 `setLoginReturnPath`로 저장한다.
- 랜딩 로그인 버튼이 저장된 경로를 `getLoginReturnPath()`(읽기 전용, 신설)로 이어받는다.

## 개선 결과

| 지표 | 개선 전 | 개선 후 | 측정 도구 |
| ---- | ------- | ------- | --------- |
| 만료 후 재로그인 시 복귀 위치 | `/home` | 원래 공유 화면 | 단위 테스트(저장·이어받기). 실기기 `미측정` |

## 남은 한계

- 실기기 검증이 없다. 팀원이 실제로 랜딩에서 로그인했는지, 백엔드가 새 로그인 시 이전 세션을 무효화하는지는 미확인.
- 부작용: 랜딩 로그인이 같은 탭에 남은 이전 returnPath를 이어받는다.
