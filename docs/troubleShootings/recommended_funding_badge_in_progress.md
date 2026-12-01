# 추천 상품의 '펀딩 중' 뱃지가 마감된 펀딩에도 붙던 문제

- 분류: 트러블슈팅
- 날짜: 2026-12-01
- 관련: 이슈 #282, 브랜치 `fix/282-logout-cache-clear-memory-cleanup`, [RecommendedWishContainer.tsx](../../src/widgets/recommended-product/RecommendedWishContainer.tsx), [recommendedProduct.ts](../../src/types/recommended-product/recommendedProduct.ts)

## 문제 상황

추천 상품 목록은 내가 그 상품으로 펀딩을 열었으면 카드에 '펀딩 중' 뱃지를 붙인다. FE는 이 판단을 `fundingId != null`로 했다.

그런데 BE `GET /api/recommended-products` 문서는 이렇게 정해 두었다.

- `fundingId`: 그 위시로 내가 연 펀딩이 **완료·취소 전**이면 그 펀딩 ID. **마감 뒤에도 완료·취소 전까지 유지된다**
- `fundingInProgress`: 마감일 전이고 조기 마감·결과 열기를 하지 않은 펀딩이면 true
- 화면 분기: **펀딩중은 `fundingInProgress == true`**

그래서 마감했지만 아직 완료하지 않은 펀딩도 목록에서 '펀딩 중'으로 보였다. FE 타입에는 `fundingInProgress` 필드가 아예 없었다.

## 과정

- 추천 상품에 `staleTime`을 줄 수 있는지 검토하다가([recommended_product_stale_time_hold.md](recommended_product_stale_time_hold.md)), 응답의 사용자별 필드가 언제 바뀌는지 확인하려고 BE 소스(`RecommendedProductService.toResponses`)와 Swagger 문서를 읽었다.
- 문서의 화면 분기 규칙과 FE 조건이 다르다는 걸 그때 발견했다. 기획 문서(BOTEM-PLAN `PL/docs`)에는 추천 상품 뱃지 규칙이 없어, BE 문서를 기준으로 삼았다.

## 해결

- 타입에 `fundingInProgress: boolean`을 추가했다.
- 뱃지 조건을 `product.fundingInProgress ? "funding" : "default"`로 바꿨다.
- MSW 목과 테스트 fixture에 필드를 채웠다.
- "fundingId가 남아 있어도 fundingInProgress가 false면 뱃지를 붙이지 않는다" 테스트를 추가했다.

## 개선 결과

| 지표                                                      | 개선 전 | 개선 후 | 측정 도구                                       |
| --------------------------------------------------------- | ------- | ------- | ----------------------------------------------- |
| 마감 후 완료 전 펀딩(`fundingId` 있음, 진행 중 아님) 뱃지 | 붙음    | 안 붙음 | Vitest (새 테스트가 수정 전 조건에서 실패)      |
| 진행 중 펀딩 뱃지 (MSW 목 상품 2)                         | 붙음    | 붙음    | `pnpm dev` + MSW, Chrome DevTools MCP 화면 확인 |

실서버 데이터에서 직접 확인하지는 않았다(마감 후 완료 전 펀딩이 있는 계정으로 추천 상품 목록을 열어 확인할 수 있다).

## 남은 한계

- 목록 화면을 켜 둔 채 마감 시각이 지나면, 다시 조회하기 전까지 뱃지가 남는다. 응답에 마감 시각이 없어 FE가 직접 판단할 수 없다. 화면 조회 중 마감 처리는 기획 결정이 필요한 문제로 따로 다룬다.
