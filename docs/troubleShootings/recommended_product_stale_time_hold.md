# 추천 상품 쿼리 staleTime — 측정 후 보류

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #282, 브랜치 `fix/282-logout-cache-clear-memory-cleanup`, [useRecommendedProductsQuery.ts](../../src/hooks/queries/recommended-product/useRecommendedProductsQuery.ts), [useRecommendedProductQuery.ts](../../src/hooks/queries/recommended-product/useRecommendedProductQuery.ts)

## 문제 상황

캐싱 점검에서 거의 바뀌지 않는 데이터에 `staleTime`을 둘 수 있는지 검토했다. 추천 상품의 목록과 순서는 운영자가 정한다(`displayOrder`). 그런데 두 쿼리 모두 기본값(`staleTime` 0)이라 화면에 들어올 때마다 다시 요청한다.

## 과정

**측정 (개선 전)**: `pnpm dev` + MSW, Chrome DevTools MCP(390px 모바일 에뮬레이션), 목 로그인 쿠키. 페이지의 `fetch`를 감싸 `/api/recommended-products` 요청 수를 셌다. 화면 이동은 모두 클라이언트 이동(`window.next.router`)이었다.

| 단계                | 요청                              | 누적 |
| ------------------- | --------------------------------- | ---- |
| 홈 → 추천 목록 진입 | `GET /api/recommended-products`   | 1    |
| 상세(3) 진입        | `GET /api/recommended-products/3` | 2    |
| 뒤로(목록)          | `GET /api/recommended-products`   | 3    |
| 홈으로              | 없음                              | 3    |
| 목록 재진입         | `GET /api/recommended-products`   | 4    |

`staleTime`을 두면 다시 들어올 때의 목록 요청 2건이 줄어든다. 그런데 화면 반응은 지금도 캐시를 먼저 보여주고 뒤에서 다시 받으므로 달라지지 않는다. 카테고리를 바꿀 때도 `keepPreviousData`로 깜빡이지 않는다.

**위험**: 응답에는 사용자마다 다른 필드가 있다(BE `RecommendedProductService.toResponses`).

- `wishId`: 위시 담기·삭제로 바뀐다. 이미 `recommendedProductsQueryKey`로 무효화한다
- `fundingId`: 펀딩 개설·완료·취소로 바뀐다. 지금은 무효화하지 않는다
- `fundingInProgress`(목록의 '펀딩 중' 뱃지): 조기 마감·결과 열기, 그리고 **마감 시각이 지나는 것만으로도** 바뀐다. mutation 무효화로는 잡을 수 없다

`staleTime`을 두면 그 시간 동안 뱃지가 틀릴 수 있다. 펀딩 mutation마다 추천 상품 무효화를 챙겨야 하는 유지 부담도 생긴다.

## 해결

적용하지 않았다. 줄어드는 것이 가벼운 GET 1~2건이고 화면 반응은 그대로라서, 정확성 위험과 유지 부담이 더 크다고 판단했다.

검토 중에 '펀딩 중' 뱃지가 `fundingInProgress` 대신 `fundingId`로 판단되던 버그를 발견해 따로 고쳤다([recommended_funding_badge_in_progress.md](recommended_funding_badge_in_progress.md)).

## 개선 결과

| 지표                        | 현재(적용 안 함) | 적용했다면 | 측정 도구                                      |
| --------------------------- | ---------------- | ---------- | ---------------------------------------------- |
| 위 흐름의 추천 상품 요청 수 | 4건              | 2건 (추정) | Chrome DevTools MCP + `fetch` 감싸기 (MSW dev) |
| 재진입 시 스켈레톤 노출     | 없음             | 없음       | 화면 확인                                      |
| 실서버 기준 요청 시간       | 미측정           | 미측정     | 실서버 계정으로 Network 탭에서 측정            |

"적용했다면"은 `staleTime`이 재진입 요청을 막는다는 동작에 따른 추정이고, 적용해서 측정한 값이 아니다.

## 남은 한계

> 이슈 #314에서 캐시 기준을 정리했다. 위의 무효화는 이미 반영돼 있다: [query_cache_strategy.md](query_cache_strategy.md)

- 다시 검토할 때: 실서버에서 추천 목록 요청이 느리거나 많다는 측정이 나올 때.
- 적용한다면 두 가지가 필요하다.
  - 펀딩 개설(`useCreateFundingMutation`)·마감(`useCloseFundingMutation`)·결과 열기(`useOpenFundingResultMutation`)·상품 변경(`useChangeFundingProductMutation`)에 `recommendedProductsQueryKey` 무효화를 추가한다.
  - 마감 시각이 지나는 변화를 위해 BE에 마감 시각 필드를 요청한다. 받으면 뱃지를 FE에서 판단(`fundingInProgress && 지금 < 마감`)하거나, `staleTime`을 함수로 두어 가장 가까운 마감까지만 신선하게 둘 수 있다(TanStack Query 5.104.2가 `staleTime: (query) => ms`를 지원).
