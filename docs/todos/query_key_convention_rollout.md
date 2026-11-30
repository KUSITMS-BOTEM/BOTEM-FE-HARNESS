# 쿼리 키 규칙 적용 — 기존 키 정렬

## 배경

[tanstack_query.md](../../.claude/rules/tanstack_query.md)는 쿼리 키를 **Swagger 경로 순서대로** 만들도록 정했다 (예: `GET /api/fundings/{fundingId}/surprise` → `["fundings", fundingId, "surprise"]`). 규칙은 신규 작성분부터 적용되고, 기존 키는 순차적으로 맞추는 중이다.

## 현재 키 (2026-11-20, Swagger 대조)

조회 훅 18개 중 17개가 Swagger 경로와 일치한다. 키 헬퍼 열은 `export const {name}QueryKey`가 있는지를 뜻한다.

| 훅                                | 키                                                    | Swagger 경로                                          | 일치 | 키 헬퍼 |
| --------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- | ---- | ------- |
| `useFriendsQuery`                 | `["friends"]`                                         | `GET /api/friends`                                    | ✅   | ❌      |
| `useFriendProfileQuery`           | `["friends", friendId, "profile"]`                    | `GET /api/friends/{friendId}/profile`                 | ✅   | ❌      |
| `useFriendWishQuery`              | `["friends", friendId, "wishes", wishId]`             | `GET /api/friends/{friendId}/wishes/{wishId}`         | ✅   | ✅      |
| `useWishProfileQuery`             | `["wish-profiles", wishProfileKey]`                   | `GET /api/wish-profiles/{wishProfileKey}`             | ✅   | ✅      |
| `usePendingContributionsQuery`    | `["fundings", fundingId, "contributions", "pending"]` | `GET /api/fundings/{fundingId}/contributions/pending` | ✅   | ✅      |
| `useClosedFundingsQuery`          | `["users", "me", "fundings", "closed"]`               | `GET /api/users/me/fundings/closed`                   | ✅   | ✅      |
| `useFundingRevealQuery`           | `["fundings", fundingId, "reveal"]`                   | **없음** (구 엔드포인트)                              | ❌   | ✅      |
| `useHomeFundingsQuery`            | `["home", "fundings"]`                                | `GET /api/home/fundings`                              | ✅   | ✅      |
| `useHomeNoFundingQuery`           | `["home", "no-funding"]`                              | `GET /api/home/no-funding`                            | ✅   | ✅      |
| `useGiftVerificationBannerQuery`  | `["home", "gift-verifications", "banner"]`            | `GET /api/home/gift-verifications/banner`             | ✅   | ✅      |
| `useGiftVerificationTargetsQuery` | `["home", "gift-verifications"]`                      | `GET /api/home/gift-verifications`                    | ✅   | ✅      |
| `usePayoutAccountsQuery`          | `["users", "me", "payout-accounts"]`                  | `GET /api/users/me/payout-accounts`                   | ✅   | ✅      |
| `useMyProfileQuery`               | `["users", "me", "profile"]`                          | `GET /api/users/me/profile`                           | ✅   | ❌      |
| `useRecommendedProductsQuery`     | `["recommended-products", category]`                  | `GET /api/recommended-products?category=`             | ✅   | ✅      |
| `useRecommendedProductQuery`      | `["recommended-products", productId]`                 | `GET /api/recommended-products/{productId}`           | ✅   | ✅      |
| `useWishesQuery`                  | `["wishes"]`                                          | `GET /api/wishes`                                     | ✅   | ✅      |
| `useHomeWishesQuery`              | `["wishes", { size }]`                                | `GET /api/wishes?page&size`                           | ✅   | ✅      |
| `useWishQuery`                    | `["wishes", wishId]`                                  | `GET /api/wishes/{wishId}`                            | ✅   | ✅      |

## 할 일

- `useFundingRevealQuery`: Swagger에 없는 `GET /api/fundings/{id}/reveal`을 부른다. 대체 API `GET /api/fundings/{id}/result`에 참여자 이름이 없어 교체를 보류했다(BE 요청 중). 교체할 때 키도 `["fundings", fundingId, "result"]`로 바꾸고 `prefetchQuery` 호출부(`HomeFundingTab.tsx`)도 같이 바꾼다.
- 키 헬퍼가 없는 훅(`useFriendsQuery`, `useFriendProfileQuery`, `useMyProfileQuery`)에 헬퍼를 도입해 `useQuery`와 `invalidateQueries`/`setQueryData`가 같이 쓰게 한다.
- 문자열 배열을 직접 쓰는 무효화·삭제 호출을 헬퍼로 바꾼다.
  - `["users", "me"]`, `["friends"]`: `useLogoutMutation.ts`, `useWithdrawMutation.ts`, `useCompleteOnboardingMutation.ts`, `ProfileCheckContainer.tsx` (도메인 접두사 전체를 지우는 용도라 접두사 헬퍼가 필요)
- 로그아웃·탈퇴 시 `["wish-profiles"]` 캐시는 지우지 않는다. 위시 프로필 응답은 로그인 여부에 따라 달라지므로(`wishesVisible`), 로그인 상태가 바뀔 때 이 캐시도 지울지 정한다.
- **도메인 단위로 한 번에 전환한다.** 키만 부분 전환하면 `invalidateQueries` 같은 호출이 prefix 불일치로 조용히 무효화에 실패한다.
- 키를 단언하는 테스트(예: `useUpdateContributionStatusMutation.test.ts`)도 함께 수정한다.

## 완료

- **추천 상품 도메인 (2026-11-30)**: `recommendedProductQueryKey` 헬퍼를 추가해 `recommendedProductsQueryKey` 접두사에서 상세 키를 만든다. 키 값은 그대로라 담기·삭제의 접두사 무효화에 영향이 없다.
- **홈 도메인 (2026-11-20)**: `homeFundingsQueryKey`·`homeNoFundingQueryKey` 헬퍼를 추가하고, 입금 확인·선물 인증 완료 mutation의 `["home", "fundings"]` 직접 사용을 헬퍼로 바꿨다. 위시 담기·삭제 시 `homeNoFundingQueryKey`도 무효화한다(펀딩 없는 홈 응답에 위시 목록이 들어 있음).

## 확인 사항

- mutation별로 응답 본문이 `OK`뿐인지(`invalidateQueries`) 반영된 값이 오는지(`setQueryData`)도 이번에 같이 점검할지 결정한다. 현재 호출부는 `invalidateQueries`·`setQueryData`를 규칙 신설 전 기준으로 골랐다.
- 로그아웃 시 캐시 정리([logout_cache_clear.md](logout_cache_clear.md))가 키 이름에 의존하므로 전환 후에도 같은 범위를 지우는지 확인한다.
