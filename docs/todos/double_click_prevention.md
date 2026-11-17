# 버튼 더블클릭 중복 제출 방지 — 공통화 검토

> 2026-11-17 갱신: 규칙이 `useRef` 동기 잠금에서 **optimistic `disabled` + `isPending`** 2중 방어로 바뀌었다([tanstack_query.md](../../.claude/rules/tanstack_query.md)). 아래 `useRef` 전제는 이전 규칙 기준이며, 기존 코드 전환은 [existing_code_migration.md](existing_code_migration.md)에서 다룬다.

## 배경

`/wish/request` 페이지에서 CodeRabbit 리뷰(PR #68)로 중복 제출 문제가 지적됐다. `useMutation`의 `isPending`은 비동기로 갱신돼 빠른 더블클릭 시 버튼이 비활성화되기 전에 요청이 두 번 나갈 수 있다. 이 페이지는 `useRef` 잠금(`isSubmitting`)으로 임시 해결했다.

## 할 일

다른 제출·액션 버튼에도 같은 문제가 있을 수 있으니, 페이지마다 ref 잠금을 복붙하지 않고 공통으로 막는 좋은 방법을 찾는다.

검토할 후보:

- 공통 훅 (예: 제출 핸들러를 감싸 동기 잠금을 거는 훅)
- `Button` 컴포넌트 자체에서 처리 (비동기 `onClick`의 진행 중 재클릭 무시)
- `QueryClient`/`MutationCache` 수준의 전역 처리

## 확인 사항

- `mutation`을 쓰는 모든 버튼 목록 파악 (`src/hooks/mutations/` 기준)
- 서버가 중복 요청을 멱등 처리하는지 백엔드에 확인
- 결정되면 [docs/decisions/](../decisions/)에 기록하고, 각 페이지의 임시 ref 잠금(`src/app/(afterLogin)/wish/request/page.tsx`)을 공통 방식으로 교체
