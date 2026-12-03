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
- `QueryClient`는 `src/lib/queryClient.ts`에서 생성한다. 서버는 요청마다 새로 만들고 브라우저만 하나를 재사용하므로(`getQueryClient`), 모듈 전역 인스턴스를 만들어 import하지 않고 훅에서는 `useQueryClient()`를 쓴다.
- 전역 `retry`는 일시 장애 코드(`RETRYABLE_CODES`)와 `ApiError`가 아닌 에러만 3회 재시도한다. 403·404·409를 막으려고 훅마다 `retry: false`를 두지 않는다. 일시 장애도 기다리지 않아야 할 때만 이유를 적고 쓴다.
- 전역 에러 처리는 `QueryCache`/`MutationCache`의 `onError`에서 처리하고, 화면별 예외가 필요하면 `meta: { skipGlobalError: true }` + 훅 자체 `onError`로 우회한다.

## 쿼리 키

- 키는 **Swagger 경로의 도메인 순서 그대로** 배열로 만든다. 경로 변수는 실제 값으로 넣는다. HTTP 메서드는 넣지 않는다.
  - 예: `GET /api/fundings/{fundingId}/surprise` → `["fundings", fundingId, "surprise"]`
- 이유: TanStack Query DevTools에서 키가 엔드포인트와 바로 대응돼 읽기 쉽다. 앞 세그먼트가 같으면 prefix로 묶여 `invalidateQueries`도 도메인 단위로 쓸 수 있다.
- 키는 도메인별 키 헬퍼로 만들어 `useQuery`와 `invalidateQueries`/`setQueryData`가 같은 헬퍼를 쓴다 (예: `fundingRevealQueryKey`). 문자열 배열을 호출부마다 다시 쓰지 않는다.

## mutation 이후 반영

백엔드 POST/PUT/PATCH/DELETE **응답 본문**을 보고 고른다 (스펙은 `/api-connect` 2단계에서 확인).

| 응답                           | 사용                              |
| ------------------------------ | --------------------------------- |
| `OK`만 오고 변경된 값이 없다   | `invalidateQueries`로 다시 조회   |
| 요청이 반영된 값이 응답에 온다 | `setQueryData`로 캐시에 바로 쓴다 |

`onMutate`로 응답 전에 캐시를 바꾸는 낙관적 갱신은 목록에서 반복 처리하고 실행 취소가 있는 화면에만 쓴다. 실패하면 이전 값으로 되돌리고 `onSettled`에서 무효화한다. 사례: [useDecideContributionsMutation](../../src/hooks/mutations/contribution/useDecideContributionsMutation.ts).

### 등록·삭제는 연관 캐시를 함께 반영한다

등록(POST)과 삭제(DELETE)는 대상 리소스의 목록·상세뿐 아니라 **그 리소스를 참조해 보여주는 다른 도메인의 캐시**도 바꾼다. mutation을 만들 때 "이 변경을 화면 어디에서 보여주는가"를 먼저 나열하고, 아래 기준으로 처리한다.

| 대상                                                               | 등록 (POST)                              | 삭제 (DELETE)                                                                                                  |
| ------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 같은 도메인 목록 (`["wishes"]`, 홈 목록 등)                        | `invalidateQueries` (목록 키만, `exact`) | `invalidateQueries` (등록과 같은 키 집합)                                                                      |
| 같은 도메인 상세 (`["wishes", id]`)                                | 응답에 값이 오면 `setQueryData`로 프리필 | 지우지 않는다 — 아직 마운트된 상세가 삭제된 항목을 재조회해 에러가 난다. 페이지를 떠나면 `gcTime`으로 정리된다 |
| 다른 도메인이 참조하는 목록·상세 (예: 위시 ↔ 추천 상품의 `wishId`) | `invalidateQueries` (도메인 접두사 전체) | `invalidateQueries` (등록 때와 같은 키를 그대로)                                                               |

- **삭제는 등록의 거울이다**: 등록 mutation이 무효화하는 키를 삭제 mutation도 똑같이 무효화한다. 등록에 쓴 키 헬퍼를 그대로 import해 한쪽만 빠지지 않게 한다.
- 무효화는 `onSuccess`에서 이동(`router.replace`/`push`)보다 먼저 호출한다. 이동한 화면이 삭제 전 값을 캐시에서 읽지 않는다.
- 삭제 응답엔 값이 없어 `setQueryData` 대상이 아니다. 목록에서 항목을 바로 빼 보이고 싶을 때만 `setQueryData`(또는 optimistic update)를 쓰고, 그래도 마지막엔 `invalidateQueries`로 서버 값과 맞춘다.
- 사례: [useAddWishMutation](../../src/hooks/mutations/wish/useAddWishMutation.ts) / [useDeleteWishMutation](../../src/hooks/mutations/wish/useDeleteWishMutation.ts).

## 캐싱 (staleTime · gcTime)

기준·등급표·쿼리별 분류는 [query_cache.md](../../docs/query_cache.md)가 원본이고, 이렇게 나눈 이유는 [query_cache_policy.md](../../docs/decisions/query_cache_policy.md)에 있다. 여기에는 훅을 만들 때 지킬 것만 둔다.

- 새 조회 훅은 시간을 직접 쓰지 않고 `...QUERY_CACHE.{등급}`([queryCache.ts](../../src/constants/queryCache.ts))을 펼치고, 그 등급을 고른 이유를 한 줄로 남긴다. 전역 기본값은 없다.
- 등급은 두 질문으로 고른다. 이 값을 바꾸는 주체가 본인 mutation뿐이고 그 mutation이 모두 반영하는가(맞으면 STATIC·SEMI_STATIC), 아니라면 타인·시간 경과로 바뀐 값이 잠깐 낡아도 금액·마감 판단에 영향이 없는가(맞으면 DYNAMIC).
- 달성률·입금 대기처럼 틀리면 안 되는 값은 `staleTime`을 두지 않고(0) `refetchInterval`로 갱신한다.
- `staleTime`을 올리기 전에, 그 값을 바꾸는 mutation이 같은 키 헬퍼로 무효화·`setQueryData`하는지 먼저 확인하고 빠진 곳을 채운다. `invalidateQueries`는 `staleTime`을 무시하고 바로 stale로 만들어, 무효화가 갖춰져 있으면 캐시를 길게 줘도 안전하다.
- 등급 수치(5분·60초)는 실서버 측정이 아니라 변경 원인·stale 비용으로 정한 값이다. 바꿀 때는 훅이 아니라 `queryCache.ts`와 기준표를 함께 고친다.
- 사례: [query_cache_strategy.md](../../docs/troubleShootings/query_cache_strategy.md) (대표 흐름의 요청 40건 → 10건).

## 중복 클릭 방지

클릭으로 요청을 보내는 버튼은 두 겹으로 막는다.

1. **1차 (즉시)**: 클릭하자마자 버튼을 optimistic하게 `disabled`로 바꿔 더블 클릭을 막는다.
2. **2차 (요청 상태)**: `isPending`/`isLoading` 같은 요청 상태를 같은 버튼에 걸어 로딩 표시와 재진입을 막는다.

### 잠금은 성공해도 풀지 않는다

훅의 `onSuccess`가 끝나면 `isPending`은 바로 `false`가 되지만 `router.push`/`replace`와 시트 전환은 그 뒤에 일어난다. `isPending`만 걸면 버튼이 잠깐 기본 상태로 돌아와 다시 눌린다. 1차 잠금은 컴포넌트 state로 두고 로딩 표시(`states="loading"`)도 이 값에 건다.

| 성공한 뒤                         | 잠금을 푸는 때                                      |
| --------------------------------- | --------------------------------------------------- |
| 다른 화면으로 이동                | 실패(`onError`·빈 응답)만                           |
| 시트가 닫히거나 다음 시트가 덮음  | 실패, 그리고 시트를 다시 열 때(또는 닫힐 때)        |
| 외부 사이트로 이동(카카오 로그인) | 실패, 그리고 `pageshow`의 `persisted`(bfcache 복원) |
| 화면에 남아 다시 눌러야 하는 버튼 | 요청이 끝날 때 (새 탭 구매, 입금 확인, 업로드 등)   |

- `isSuccess`로 대신하지 않는다. 클릭 직후를 막지 못하고, 마운트된 채 남는 시트에서는 영영 잠긴다.
- 카카오 로그인 버튼은 [useKakaoLogin](../../src/hooks/mutations/auth/useKakaoLogin.ts)을 쓴다.
- 사례: [PayoutAccountContainer](../../src/widgets/payout-account/PayoutAccountContainer.tsx)(이동), [NameEditContainer](../../src/widgets/user/NameEditContainer.tsx)(시트).

`useRef` 동기 잠금은 규칙이 아니다.
