# 전체 새로고침 이동 중 퇴장 복구 타이머가 화면을 되돌리던 문제

- 분류: 트러블슈팅
- 날짜: 2026-12-01
- 관련: 이슈 #282, 브랜치 `fix/282-logout-cache-clear-memory-cleanup`, [usePageExit.ts](../../src/hooks/usePageExit.ts), [ProfileCheckContainer.tsx](../../src/widgets/auth/ProfileCheckContainer.tsx), 선행 사례 [logout_full_reload_cache_clear.md](logout_full_reload_cache_clear.md)

## 문제 상황

회원가입 화면에서 뒤로가기를 누르면 로그아웃한 뒤 화면이 오른쪽으로 밀려나며 랜딩으로 간다. [선행 사례](logout_full_reload_cache_clear.md)에서 이 이동을 `router.replace("/")`에서 `window.location.replace("/")`(전체 새로고침)로 바꿨다.

`usePageExit`은 퇴장 모션이 끝나 이동 콜백을 부른 뒤 1.5초(`PAGE_EXIT_RECOVER_MS`) 복구 타이머를 건다. 그때까지 페이지가 남아 있으면 이동이 실패한 것으로 보고 퇴장 상태를 되돌린다. 이 타이머는 컴포넌트가 언마운트될 때만 지워진다.

- 클라이언트 이동은 바로 언마운트되므로 타이머가 지워진다.
- 전체 새로고침은 새 문서 응답이 올 때까지 지금 페이지가 그대로 남아 있다.

그래서 응답이 1.5초보다 늦으면 로그아웃은 이미 끝났는데 밀려났던 회원가입 화면이 다시 미끄러져 들어온다. 그 뒤에야 랜딩으로 바뀐다. PR 전 `/quality-review`에서 코드 경로로 발견했다.

## 과정

- 복구 타이머는 `router.back()`처럼 기록이 없어 아무 일도 하지 않는 클라이언트 이동을 위한 것이다. 밀려난 빈 화면에 사용자가 갇히지 않게 해 준다.
- 전체 새로고침은 결과가 둘 중 하나다. 새 페이지로 바뀌거나, 요청이 실패해 브라우저 에러 페이지로 바뀐다. 어느 쪽이든 지금 페이지가 남지 않으니 복구할 상황이 없다.
- 검토한 대안
  - **복구 시간을 늘리기**: 모든 화면의 복구 대기 시간도 함께 길어지고, 더 느린 응답에서는 같은 문제가 남아 버렸다.
  - **`ProfileCheckContainer`에서 `exitPage`를 빼고 바로 이동하기**: 다른 화면과 같은 퇴장 모션이 사라져 버렸다.
  - **`beforeunload`에서 타이머 지우기**: 리스너가 브라우저에 따라 bfcache를 막을 수 있고, 이 화면만을 위해 모든 화면에 리스너를 다는 셈이라 버렸다.
- 전체 새로고침으로 이동하는 호출부는 18곳 중 `ProfileCheckContainer` 한 곳뿐이었다. 그래서 그 호출부만 복구를 끄도록 했다.

## 해결

- `exitPage(type, onComplete, { recover = true } = {})`: 선택 인자를 추가했다. `recover: false`면 이동 콜백만 부르고 복구 타이머를 걸지 않는다. 인자를 넘기지 않는 기존 호출부 17곳은 동작이 그대로다.
- 회원가입 뒤로가기는 `exitPage("slide", () => {}, { recover: false })`를 쓴다.
  - 처음에는 이동 콜백에서 `window.location.replace("/")`를 불렀다.
  - 이후 PR 리뷰 반영으로 새로고침을 로그아웃 훅의 `onSuccess`가 맡게 됐다([선행 사례](logout_full_reload_cache_clear.md) 「해결」).
  - 그래서 이 화면은 새 문서가 올 때까지 밀려나기만 한다. 복구를 꺼야 하는 이유는 그대로다.
- 단위 테스트를 추가했다(`src/hooks/__tests__/usePageExit.test.ts`). `recover: false`로 이동하면 걸린 타이머가 0개이고, 1.5초가 지나도 퇴장 상태가 유지되는지 검증한다.

## 개선 결과

| 지표                                                    | 개선 전          | 개선 후 | 측정 도구                                          |
| ------------------------------------------------------- | ---------------- | ------- | -------------------------------------------------- |
| 전체 새로고침 이동 후 걸린 복구 타이머 수               | 1개              | 0개     | Vitest fake timers `vi.getTimerCount()`            |
| 1.5초 뒤 퇴장 상태(밀려난 화면 유지)                    | 되돌아감(`null`) | 유지    | Vitest `advanceTimersByTime(PAGE_EXIT_RECOVER_MS)` |
| 느린 응답에서 회원가입 화면이 다시 보이는가(실브라우저) | 미측정           | 미측정  | —                                                  |

실브라우저 확인은 미측정이다. 측정하려면 Chrome DevTools Network에서 랜딩 문서 요청이 1.5초를 넘도록 감속한다(예: 사용자 지정 지연 3000ms). 그다음 회원가입 화면에서 뒤로가기를 누르고, 랜딩으로 바뀌기 전에 화면이 다시 들어오는지 Performance 녹화나 화면 녹화로 확인한다.

## 남은 한계

- 앞으로 다른 화면에서 `exitPage`와 전체 새로고침을 함께 쓰면 `{ recover: false }`를 직접 넘겨야 한다. 이동 방식을 훅이 알아서 판단하지는 않는다.
