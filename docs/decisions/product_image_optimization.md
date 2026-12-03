# 상품 이미지만 Next 이미지 최적화를 쓴다 (Vercel Hobby, 캐시 31일) — 2026-12-02 원복

> 작성일: 2026-11-30 · 원복: 2026-12-02 (이슈 #302)

측정 수치와 과정은 [recommended_wish_optimization.md](../troubleShootings/recommended_wish_optimization.md)에 있다.

## 원복 (2026-12-02): 상품 이미지도 `unoptimized`로 원본을 받는다

**결정:** `images.remotePatterns`·`minimumCacheTTL`, `productImage.ts`, `useOptimizedImage.ts`를 삭제하고 `WishCard`·`ProductInfo`를 `unoptimized`로 되돌렸다. 아래 2026-11-30 결정은 더 이상 적용하지 않는다.

**근거**

- 백엔드가 상품 이미지를 WebP + 새 URL로 교체했다(추천 상품과 기존 위시·펀딩 주소가 `.webp`인 것을 배포 환경에서 팀원이 확인).
- 샘플 1장이 PNG 383,583B에서 WebP 17,884B로 줄어 용량 절감의 대부분을 원본이 가져갔다. 최적화를 유지해 더 줄이는 양보다 코드와 월 5,000회 한도 관리를 없애는 쪽을 택했다.

**감수하는 것**

- 카드 1장에 약 6~11KB를 더 받는다(`/_next/image` 폭 640 기준 11,750B, 384 기준 6,536B). 60px 썸네일은 1.9KB 대신 18KB를 받는다.
- S3 응답에 `Cache-Control`이 없어 최적화가 붙여 주던 31일 브라우저 캐시가 사라진다. 백엔드에 헤더 추가를 요청한다.

**다시 볼 때:** 상품 이미지 원본이 커지거나, 화면 크기보다 훨씬 큰 원본이 들어올 때.

## 원래 결정 (2026-11-30, 폐기)

PNG 원본(720×720, 장당 340~380KB)이 `/wish/recommended`의 병목이었다(이슈 #269). 백엔드의 WebP 교체가 FE 일정 밖에 있어, S3 `botem-images`의 `product/` 이미지만 `next/image` 최적화를 적용하고 `minimumCacheTTL`을 31일로 뒀다.

- 근거: 도메인이 한 곳이라 `remotePatterns`를 경로까지 좁힐 수 있었고(설정하지 않은 주소를 최적화하면 렌더 중 에러가 나므로 [next_image_unconfigured_host_error.md](../learnings/next_image_unconfigured_host_error.md) 대상을 주소로 가름), 원본에 `Cache-Control`이 없어 `minimumCacheTTL`이 만료 주기가 된다. 변환 횟수는 Hobby 한도(월 5,000회)에 맞춰 31일로 잡았다(계산상 4시간 기본값은 월 최대 약 100,000회, 31일은 약 560회).
- 감수한 점: 같은 URL의 원본을 바꾸면 최대 31일 이전 이미지가 보여 이미지를 바꿀 때는 URL을 바꿔야 한다. 한도를 넘으면 새 변환이 402로 실패해 `onError`에서 원본으로 다시 받는다.

## 버린 대안 (당시)

- **원본만 WebP로 교체**: 가장 단순하지만 교체 시점이 FE 밖이라 당시에는 택하지 않았다. 결과적으로 이 방법으로 정리됐다.
- **같은 S3 키에 덮어쓰기**: `.png` 이름에 WebP가 들어가고 원본이 사라진다.
- **모든 외부 이미지 최적화**: 허용 도메인을 넓혀야 하고 사용량이 예측되지 않는다.
- **홈에서 목록 미리 가져오기, 카테고리 클라이언트 필터**: 줄일 수 있는 API 시간이 약 57ms라 보류했다.
