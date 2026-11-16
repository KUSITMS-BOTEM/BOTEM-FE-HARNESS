# 이동할 화면의 데이터를 받아 둔 뒤 이동해서 다음 화면의 로딩 상태를 없애기

> 작성일: 2026-11-16
> 브랜치: `ui/135-home-funding-card-status`
> 결론: **연출 끝에 화면을 이동한다면 `await queryClient.prefetchQuery(options)` 후 `router.push`하고, 같은 `queryOptions` + `staleTime`으로 도착 화면이 그 캐시를 그대로 쓰게 한다**

## 증상 / 문제

홈의 마감 카드를 탭하면 카드 연출(눌림·페이드)이 끝난 뒤 `/funding/{id}/reveal`로 이동한다. 도착 화면이 데이터를 받는 동안 로딩 스피너가 끼어서, Figma처럼 연출 뒤 결과 화면이 바로 이어지지 않았다.

## 원인 / 패턴

- 도착 화면은 `useFundingRevealQuery`로 마운트된 다음에야 요청을 시작한다. 그래서 `isLoading` 구간이 반드시 생긴다.
- 해결 구조:
  1. 쿼리 설정을 `queryOptions`로 훅 파일에서 export한다(`fundingRevealQueryOptions`). 이동하는 쪽과 도착 화면이 같은 키·`queryFn`을 쓴다.
  2. 이동하는 쪽: `await queryClient.prefetchQuery(options)` → `router.push`. `prefetchQuery`는 실패해도 throw하지 않으므로, 실패하면 그대로 이동해 도착 화면의 재시도 UI에 맡긴다.
  3. `queryOptions`에 `staleTime`(여기서는 60초, 이유는 주석으로)을 준다. 없으면 도착 화면이 마운트될 때 같은 요청을 한 번 더 보낸다. 데이터는 이미 있으니 스피너는 안 보이지만 요청이 중복된다.
- 연출이 없는 경로(모션 줄이기 설정 → 탭 즉시 `onClick`)에서는 받아 오는 동안 연타가 가능하다. 그래서 `useRef` 동기 잠금을 건다. 이동하면 언마운트되므로 풀지 않는다. 잠금 원리는 [mutation_button_double_submit.md](mutation_button_double_submit.md)와 같다.

## 배제한 가설

- 탭하는 순간 요청을 시작해 연출 시간과 겹치기: 흰 화면 대기가 거의 사라지지만 보류했다. 요청 시점이 앞당겨지는데, `GET /reveal`에 서버 부수효과(공개 처리 등)가 없는지 확인하지 못했다.
- 응답을 추측해 `setQueryData`로 미리 채우기: 서버 값을 지어내는 것이라 [async_states.md](../../.claude/rules/async_states.md)의 "값을 지어내 채우지 않는다"에 걸린다.

## 결론 및 참고

- 구현: `src/widgets/home/HomeFundingTab.tsx`(`openReveal`), `src/hooks/queries/funding/useFundingRevealQuery.ts`
- 테스트: `HomeFundingTab.test.tsx` — 응답 전에는 이동하지 않는다, 연타해도 요청·이동이 한 번만 일어난다
- 남은 한계: 요청이 연출 끝에 시작돼 응답이 올 때까지 흰 화면이 유지된다(MSW 기준 0.3s).
