# 로그아웃 시 사용자 데이터 캐시 전체 제거

## 배경

친구 페이지 PR(#103) CodeRabbit 리뷰 대응 중, 로그아웃·탈퇴 때 `["friends"]` 쿼리만 추가로 제거했다(`useLogoutMutation`, `useWithdrawMutation`, `ProfileCheckContainer`). 이어진 보안 감사에서 같은 유형의 문제가 다른 쿼리에도 남아 있다고 확인됐다.

로그아웃 시 지워지는 키는 `["users", "me"]`와 `["friends"]`뿐이다. 아래 키는 지워지지 않는다.

- `["wishes"]`
- `["wishes", "home"]`
- `["home", "fundings"]`
- `["home", "no-funding"]`

같은 탭에서 다른 계정으로 다시 로그인하면 새 조회가 끝나기 전까지 이전 사용자의 위시·홈 데이터가 잠깐 보일 수 있다. `QueryClient`에 `staleTime` 설정이 없어 캐시가 그대로 노출된다.

## 할 일

로그아웃·탈퇴 성공 시 키를 하나씩 나열해 제거하는 대신 `queryClient.clear()`로 캐시를 한 번에 비우는 방식을 검토한다. 새 쿼리가 추가될 때마다 제거 목록을 갱신하지 않아도 된다.

## 확인 사항

- 적용 위치: `useLogoutMutation`, `useWithdrawMutation`, `ProfileCheckContainer`의 `handleBack` (현재 `removeQueries`를 호출하는 세 곳)
- `clear()` 직후 화면에 남아 있는 `useQuery` 구독이 즉시 재조회를 일으켜 비로그인 상태에서 401을 내지 않는지 확인 (이동이 먼저 일어나는 순서인지)
- 온보딩 완료 시 `["users", "me"]`를 제거하는 `useCompleteOnboardingMutation`은 로그아웃과 성격이 달라 대상에서 제외
- 결정되면 해당 훅들의 `removeQueries` 호출을 교체하고, 로그아웃 후 캐시가 비는 단위 테스트를 추가
