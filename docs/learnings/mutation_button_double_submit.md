# mutate 버튼을 isPending으로 막아도 연타·성공 직후 재클릭으로 중복 요청이 나감

> 작성일: 2026-11-11
> 브랜치: `feat/72-add-wish-redirect-to-detail`
> 결론: **버튼 비활성화는 UI일 뿐이다. 중복 방지는 클릭 핸들러의 동기 ref 잠금으로 건다**
> 2026-11-17: 현업 피드백으로 프로젝트 규칙은 optimistic `disabled` + `isPending` 2중 방어로 교체됐다([tanstack_query.md](../../.claude/rules/tanstack_query.md)). 아래 증상 기록은 보존하며, 새 방식에서도 재현되는지는 [todos/existing_code_migration.md](../todos/existing_code_migration.md)에서 확인한다.
> 2026-11-30: TanStack Query 5.104.2 소스에서 훅의 `onSuccess`가 끝난 뒤에 `success`로 바뀌는 것을 확인했다. 화면 전반의 버튼은 ref 대신 컴포넌트 state로 잠그고 실패 때만 푸는 방식으로 고쳤다. 현재 기준은 [tanstack_query.md](../../.claude/rules/tanstack_query.md) 「중복 클릭 방지」다.
> 2026-11-30: `RecommendedProductDetailContainer`도 state 잠금으로 바꿨다. 데스크탑 Chromium(dev 서버)의 마우스 연타에서 중복 요청은 재현되지 않았다. 아래 「결론」의 ref 잠금은 과거 구현이다.

## 증상 / 문제

`isPending`일 때 버튼을 `disabled`로 막았는데도, 빠른 더블클릭이나 성공 직후 `router.replace`로 이동하는 사이의 재클릭으로 `mutate`가 두 번 호출될 수 있다.

## 원인 / 패턴

- 클릭 직후: `isPending`이 true인 렌더가 반영되기 전에 두 번째 클릭이 들어올 수 있다. (옵저버 알림이 비동기로 전달된다고 추정했고, 라이브러리 소스로는 미확인)
- 성공 직후: `isPending`은 false로 돌아가지만 화면 전환은 비동기라 그 전까지 버튼이 다시 활성화된다.
- 렌더된 state는 둘 다 못 막는다. `useRef` 잠금은 클릭 핸들러에서 동기로 읽고 쓰므로 막는다.

## 배제한 가설

- `isSuccess`만 disabled에 추가: 성공 직후 틈만 막고 클릭 직후 틈은 못 막는다. 시각 표시용으로만 같이 쓴다.

## 결론 및 참고

- 핸들러에서 `if (ref.current) return; ref.current = true;`로 잠그고, `mutate(body, { onError: () => (ref.current = false) })`로 실패 때만 푼다. 성공하면 화면이 전환될 때까지 잠금을 유지한다.
- 구현·테스트: `RecommendedProductDetailContainer.tsx`, `RecommendedProductDetailContainer.test.tsx`
- 회고용 사례: [wish_add_double_submit.md](../troubleShootings/wish_add_double_submit.md)
- 같은 구조(`mutate` 버튼 + 성공 후 이동)인 다른 화면은 점검하지 않았다.
