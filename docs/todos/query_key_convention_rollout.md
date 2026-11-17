# 쿼리 키 규칙 적용 — 기존 키 정렬

## 배경

[tanstack_query.md](../../.claude/rules/tanstack_query.md)는 쿼리 키를 **Swagger 경로 순서대로** 만들도록 정했다 (예: `GET /api/fundings/{fundingId}/surprise` → `["fundings", fundingId, "surprise"]`). 규칙은 신규 작성분부터 적용되고, 기존 키는 아직 임의 이름이다.

## 현재 키 (조사 시점 기준)

| 현재 키 | 훅 |
| ------- | -- |
| `["friends"]` | `useFriendsQuery` |
| `["wishes"]`, `["wishes", "home"]`, `["wishes", wishId]` | `useWishesQuery`, `useHomeWishesQuery`, `useWishQuery` |
| `["home", "fundings"]`, `["home", "no-funding"]` | `useHomeFundingsQuery`, `useHomeNoFundingQuery` |
| `["users", "me", "profile"]`, `["users", "me", "payout-accounts"]` | `useMyProfileQuery`, `usePayoutAccountsQuery` |
| `["recommendedProducts", productId]`, `["recommendedProducts", category]` | `useRecommendedProductQuery`, `useRecommendedProductsQuery` |
| `fundingRevealQueryKey(fundingId)`, `pendingContributionsQueryKey(fundingId)` | 키 헬퍼 이미 존재 |

## 할 일

- 각 키를 실제 Swagger 경로와 대조해 정렬한다. 예: `["recommendedProducts", ...]`이 실제 경로(`/api/recommended-products/...` 등)와 같은 세그먼트인지 확인.
- 도메인 키 헬퍼가 없는 훅에 헬퍼를 도입해 `useQuery`와 `invalidateQueries`/`setQueryData`가 같이 쓰게 한다.
- **도메인 단위로 한 번에 전환한다.** 키만 부분 전환하면 `invalidateQueries({ queryKey: ["home", "fundings"] })` 같은 호출이 prefix 불일치로 조용히 무효화에 실패한다.
- 키를 바꾸는 곳은 조회 훅뿐 아니라 `invalidateQueries`·`setQueryData`·`removeQueries`·`prefetchQuery` 호출부 전체다. 예: `ProfileCheckContainer.tsx`의 `removeQueries(["users","me"])`, `["friends"]`, `useUpdateContributionStatusMutation.ts`의 `["home","fundings"]`.
- 키를 단언하는 테스트(예: `useUpdateContributionStatusMutation.test.ts`)도 함께 수정한다.

## 확인 사항

- mutation별로 응답 본문이 `OK`뿐인지(`invalidateQueries`) 반영된 값이 오는지(`setQueryData`)도 이번에 같이 점검할지 결정한다. 현재 호출부는 `invalidateQueries`·`setQueryData`를 규칙 신설 전 기준으로 골랐다.
- 로그아웃 시 캐시 정리([logout_cache_clear.md](logout_cache_clear.md))가 키 이름에 의존하므로 전환 후에도 같은 범위를 지우는지 확인한다.
