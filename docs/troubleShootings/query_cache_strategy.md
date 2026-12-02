# 쿼리 캐시 시간을 변경 원인 기준 3등급으로 정리

- 분류: 최적화
- 날짜: 2026-12-02
- 관련: 이슈 #314, 브랜치 `refactor/314-query-cache-strategy`, [query_cache_policy.md](../decisions/query_cache_policy.md), [queryCache.ts](../../src/constants/queryCache.ts)

## 문제 상황

`queryClient`에 기본 `staleTime`이 없고, 쿼리 26개 중 시간을 지정한 건 4개였다. 나머지는 화면 진입·뒤로가기·시트 재오픈마다 다시 요청했다. 지정된 값도 60초·Infinity처럼 쿼리마다 기준 없이 정해져 있었다.

## 과정

- 쿼리를 하나씩 열어 "이 값을 누가 바꾸는가"를 확인했다. 응답 타입(`WishResponse`·`FriendResponse`·`HomeFundingCardResponse`)과 mutation 75곳의 무효화·`setQueryData` 대상을 대조했다.
- 보류했던 [추천 상품 staleTime](recommended_product_stale_time_hold.md)의 전제를 다시 확인했다. 개설·마감·연장·상품 변경 mutation은 이미 `recommendedProductsQueryKey`를 무효화하고 있어, 무효화 누락이라는 위험은 해소돼 있었다.
- 위시·친구는 처음에 5분으로 잡았다가 올렸다 내렸다. `status`·`fundingId`·`fundingDeadline`이 마감 시각 경과나 타인 행동으로 바뀌고 내 mutation은 이를 알지 못해서, 60초로 낮췄다.

## 해결

- `QUERY_CACHE`(STATIC / SEMI_STATIC 5분 / DYNAMIC 60초) 등급 상수를 두고 쿼리 훅 22개가 `...QUERY_CACHE.{등급}`으로 쓴다. 전역 기본값은 두지 않았다.
- 달성률·입금 대기처럼 틀리면 안 되는 쿼리(펀딩 상세·개설자 관리·입금 대기·추천 상품 목록)는 기존 설정을 그대로 뒀다.

## 개선 결과

| 지표                            | 전     | 후          | 측정 도구                                           |
| ------------------------------- | ------ | ----------- | --------------------------------------------------- |
| 캐시 시간이 있는 쿼리 수        | 4/26   | 24/26       | 코드 확인 (나머지 2개는 실시간이라 의도적으로 제외) |
| 홈 → 위시 → 상세 → 뒤로 요청 수 | 미측정 | 미측정      | 아래 측정 방법                                      |
| 단위 테스트                     | -      | 2088건 통과 | `pnpm test`                                         |

측정 방법: `pnpm dev`(MSW) + Chrome DevTools로 `window.fetch`를 감싸 `/api/*` 요청을 센다. 홈 → 위시 목록 → 위시 상세 → 뒤로 → 친구 → 추천 상품 → 홈 순서의 클라이언트 이동에서 변경 전(`dev` 브랜치)과 후를 같은 순서로 비교한다. 위 표의 요청 수는 이 측정으로 채운다.

## 남은 한계

- 등급 수치(5분·60초)는 실서버 갱신 주기를 측정한 값이 아니라 변경 원인·stale 비용으로 정했다. 실서버에서 요청이 많거나 낡은 값 제보가 나오면 조정한다.
- DYNAMIC 쿼리는 최대 60초 낡은 값이 보일 수 있다. 홈 카드 달성률은 친구가 보태도 최대 1분 뒤에 반영된다.
- 응답에 마감 시각이 없는 쿼리(위시·친구 프로필)는 마감 시각에 맞춘 재조회를 쓰지 못한다. BE가 시각 필드를 주면 `hasPassedDeadline` 패턴으로 바꿀 수 있다.
