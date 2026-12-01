# 로그아웃·탈퇴 뒤 이전 계정의 캐시가 남던 문제를 전체 새로고침으로 해결

- 분류: 트러블슈팅
- 날짜: 2026-12-01
- 관련: 이슈 #282, 브랜치 `fix/282-logout-cache-clear-memory-cleanup`, [clearSignedOutSession.ts](../../src/utils/auth/clearSignedOutSession.ts), [handleLogoutClick.ts](../../src/utils/auth/handleLogoutClick.ts), [handleWithdrawClick.ts](../../src/utils/auth/handleWithdrawClick.ts), [ProfileCheckContainer.tsx](../../src/widgets/auth/ProfileCheckContainer.tsx)

## 문제 상황

로그아웃·탈퇴에 성공하면 `router.replace("/")`로 랜딩에 갔다. 클라이언트 이동이라 TanStack Query 캐시와 Zustand 메모리 store가 그대로 남는다. 같은 탭에서 다른 계정으로 로그인하면, 새로 받기 전까지 이전 계정의 위시·홈·펀딩 데이터가 잠깐 보일 수 있다.

정리하는 코드도 세 곳마다 달랐다.

| 위치                          | 하던 정리                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 로그아웃(`useLogoutMutation`) | `["users","me"]`·`["friends"]`·공유 링크 내 보탬 조회 삭제, 비회원 비밀번호 store 초기화, 위시 안내 플래그 삭제 |
| 탈퇴(`useWithdrawMutation`)   | `["users","me"]`·`["friends"]` 삭제만                                                                           |
| 회원가입 뒤로가기             | 로그아웃 정리 + 같은 키를 한 번 더 삭제                                                                         |

sessionStorage에 persist되는 선물 바꾸기 store(`botem-gift-change`)와 회원가입 흐름(`signupFlow`)은 어디서도 지우지 않았다.

## 과정

- 처음 안은 `queryClient.removeQueries`를 키마다 나열하는 대신 `queryClient.clear()`로 한 번에 비우는 것이었다(이전 todo `logout_cache_clear.md`의 안. 이번에 해결해 삭제).
- 그런데 `clear()`든 `removeQueries`든 **클라이언트 이동이 끝나기 전에 화면에 남아 있는 `useQuery`가 다시 렌더되면, 비워진 키를 새 쿼리로 만들어 다시 요청한다.** 401이 한 번 나가고 스켈레톤이 깜빡일 수 있다.
- 수정 전 코드로 실제로 재현해 보니 이 문제가 일어나고 있었다. `removeQueries`로 지웠어야 할 `["users","me","profile"]`이 로그아웃 시각에 다시 채워져 **이전 계정의 프로필(이름·이메일·생일 등 8개 필드)이 캐시에 남아 있었다.** 이 쿼리는 `gcTime: Infinity`라 시간이 지나도 사라지지 않는다.
- 그래서 키를 지우는 대신 인증 만료 때 이미 쓰던 방식(`redirectToLanding`, `src/lib/queryClient.ts`)대로 **전체 새로고침**을 택했다. 쿼리 캐시와 메모리 store가 한 번에 비고, 재요청도 생기지 않는다. 대가는 랜딩을 새로 불러오는 시간이다.

## 해결

- `clearSignedOutSession()`을 새로 만들어 로그아웃·탈퇴 mutation의 `onSuccess`가 함께 쓴다.
  - `markSignedOut()`: 새로고침 전에 끝나는 요청의 401을 인증 만료로 안내하지 않게 한다
  - 새로고침에도 남는 sessionStorage 3개(`botem-gift-change`, `shouldShowWishPrompt`, `signupFlow`)를 지운다
- 성공하면 로그아웃·탈퇴 mutation의 `onSuccess`가 `clearSignedOutSession()` 뒤 `window.location.replace("/")`로 이동한다.
  - 처음에는 호출부 세 곳(`handleLogoutClick`, `handleWithdrawClick`, 회원가입 뒤로가기)이 `mutate(…, { onSuccess })`로 이동했다.
  - PR 리뷰(CodeRabbit)에서 문제가 나왔다. 응답 전에 화면을 떠나 언마운트되면 TanStack Query가 `mutate`에 넘긴 콜백을 실행하지 않는다. 예를 들어 탈퇴 중에도 내 프로필의 뒤로가기는 잠기지 않는다. 그러면 새로고침이 빠지고 캐시가 남는다.
  - 그래서 언마운트와 관계없이 실행되는 훅의 `onSuccess`로 이동을 옮겼다. 호출부에는 실패 때 잠금을 푸는 처리만 남았다.
- 새로고침이 대신하는 `removeQueries`·`guestBotemStore.reset()` 호출은 지웠다(비회원 비밀번호 store는 persist하지 않아 새로고침으로 사라진다).

## 개선 결과

같은 절차로 수정 전·후를 측정했다: 목 로그인 → 홈 → 추천 상품 목록 → 홈 → 위시 탭 → sessionStorage 3개 키 설정 → 메뉴 → 로그아웃 → 랜딩 도착 3초 뒤 확인.

| 지표                                    | 개선 전                                                 | 개선 후   | 측정 도구                                       |
| --------------------------------------- | ------------------------------------------------------- | --------- | ----------------------------------------------- |
| 로그아웃 뒤 쿼리 캐시에 남은 쿼리 수    | 9개 (이전 계정의 프로필·홈·위시·계좌·친구·추천 상품 등) | 0개       | TanStack Query DevTools 쿼리 목록               |
| 남은 sessionStorage 키 (3개 중)         | 2개 (`botem-gift-change`, `signupFlow`)                 | 0개       | `sessionStorage.getItem` (Chrome DevTools MCP)  |
| 이전 계정 프로필 데이터가 캐시에 남는가 | 남음 (`gcTime: Infinity`, 관찰자 0)                     | 남지 않음 | TanStack Query DevTools Query Details           |
| 문서 새로고침 여부                      | 없음 (클라이언트 이동)                                  | 있음      | 이동 전 `window`에 둔 표시 값이 사라졌는지 확인 |

측정 환경: `pnpm dev` + MSW, Chrome DevTools MCP(390px 모바일 에뮬레이션, 격리된 브라우저 컨텍스트). 랜딩을 새로 불러오는 데 드는 시간은 미측정이다(측정하려면 로그아웃 클릭부터 랜딩 LCP까지를 Performance 탭으로 녹화).

## 남은 한계

- 로그인 뒤 돌아갈 경로(`loginReturnPathStorage`)는 로그아웃 때 지우지 않는다. 경로 문자열뿐이라 확인된 문제는 없다(보안 감사에서 범위 밖 관찰로 나옴).
- 단위 테스트의 `next/navigation` 목은 렌더할 때마다 새 router 객체를 돌려줘 `[router]` effect가 다시 실행된다. 실제 앱에서는 router가 같은 객체라 해당 없다.
