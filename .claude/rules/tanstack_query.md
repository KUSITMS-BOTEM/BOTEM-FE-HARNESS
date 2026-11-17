---
description: TanStack Query 규칙 (훅·서비스·위젯에서 서버 데이터 조회/변경 코드를 작성할 때)
paths:
  - "src/hooks/**/*.ts"
  - "src/apis/**/*.ts"
  - "src/widgets/**/*.tsx"
---

# TanStack Query

서버 상태(조회·변경) 코드의 단일 규칙. 새 훅 파일을 처음 만들 때는 주입이 늦으므로 직접 Read한다.

## 구조

- `queryFn`/`mutationFn`은 `apis` service 함수를 직접 참조한다 (예: `mutationFn: authService.postLogin`). 훅 내부에서 ky를 직접 호출하지 않는다.
- 훅은 API(엔드포인트) 단위로 1파일 1훅. `src/hooks/queries/{도메인}/use{Name}.ts`, `src/hooks/mutations/{도메인}/use{Name}.ts`에 위치한다.
- `QueryClient`는 `src/lib/queryClient.ts`에서 생성한다. 전역 에러 처리는 `QueryCache`/`MutationCache`의 `onError`에서 처리하고, 화면별 예외가 필요하면 `meta: { skipGlobalError: true }` + 훅 자체 `onError`로 우회한다.

## 쿼리 키

- 키는 **Swagger 경로의 도메인 순서 그대로** 배열로 만든다. 경로 변수는 실제 값으로 넣는다. HTTP 메서드는 넣지 않는다.
  - 예: `GET /api/fundings/{fundingId}/surprise` → `["fundings", fundingId, "surprise"]`
- 이유: TanStack Query DevTools에서 키가 엔드포인트와 바로 대응돼 읽기 쉽다. 앞 세그먼트가 같으면 prefix로 묶여 `invalidateQueries`도 도메인 단위로 쓸 수 있다.
- 키는 도메인별 키 헬퍼로 만들어 `useQuery`와 `invalidateQueries`/`setQueryData`가 같은 헬퍼를 쓴다 (예: `fundingRevealQueryKey`). 문자열 배열을 호출부마다 다시 쓰지 않는다.
- 기존 코드는 아직 이 규칙과 다르다. 전환 계획은 [todos/query_key_convention_rollout.md](../../docs/todos/query_key_convention_rollout.md).

## mutation 이후 반영

백엔드 POST/PUT/PATCH/DELETE **응답 본문**을 보고 고른다 (스펙은 `/api-connect` 2단계에서 확인).

| 응답 | 사용 |
| ---- | ---- |
| `OK`만 오고 변경된 값이 없다 | `invalidateQueries`로 다시 조회 |
| 요청이 반영된 값이 응답에 온다 | `setQueryData`로 캐시에 바로 쓴다 |

## 중복 클릭 방지

클릭으로 요청을 보내는 버튼은 두 겹으로 막는다.

1. **1차 (즉시)**: 클릭하자마자 버튼을 optimistic하게 `disabled`로 바꿔 더블 클릭을 막는다.
2. **2차 (요청 상태)**: `isPending`/`isLoading` 같은 요청 상태를 같은 버튼에 걸어 로딩 표시와 재진입을 막는다.

`useRef` 동기 잠금은 규칙이 아니다. 기존 코드의 전환은 [todos/existing_code_migration.md](../../docs/todos/existing_code_migration.md).
