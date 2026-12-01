# 상품 이미지만 Next 이미지 최적화를 쓴다 (Vercel Hobby, 캐시 31일) — 2026-12-02 원복

> 작성일: 2026-11-30 · 원복: 2026-12-02 (이슈 #302)

## 원복 (2026-12-02): 상품 이미지도 `unoptimized`로 원본을 받는다

**결정:** `images.remotePatterns`·`minimumCacheTTL`, `productImage.ts`, `useOptimizedImage.ts`를 삭제하고 `WishCard`·`ProductInfo`를 `unoptimized`로 되돌렸다. 아래 2026-11-30 결정은 더 이상 적용하지 않는다.

**근거**

- 백엔드가 상품 이미지를 WebP + 새 URL로 교체했다. 추천 상품과 기존 위시·펀딩의 주소가 `.webp`인 것은 배포 환경에서 팀원이 확인했다
- 용량 절감의 대부분을 원본이 가져갔다. 최적화를 유지해 더 줄이는 양보다 코드와 월 5,000회 한도 관리를 없애는 쪽을 택했다

| 샘플 `GIFT-10` 1장                         | 크기     |
| ------------------------------------------ | -------- |
| 이전 PNG 원본                              | 383,583B |
| WebP 원본 (S3, 원복 후 받는 값)            | 17,884B  |
| `/_next/image` 폭 640 (WebP 원본, 품질 75) | 11,750B  |
| 〃 폭 384                                  | 6,536B   |
| 〃 폭 128                                  | 1,904B   |

2026-12-02 로컬 개발 서버와 S3 응답 크기를 `curl`로 쟀다.

**감수하는 것**

- 카드 1장에 약 6~11KB를 더 받는다. 추천 첫 10개면 약 60~110KB다(샘플 1장 기준 계산). 60px 썸네일은 1.9KB 대신 18KB를 받는다
- S3 응답에 `Cache-Control`이 없어, 최적화가 붙여 주던 31일 브라우저 캐시가 사라진다. 백엔드에 헤더 추가를 요청한다

**다시 볼 때:** 상품 이미지 원본이 커지거나, 화면 크기보다 훨씬 큰 원본이 들어올 때.

## 맥락 (2026-11-30)

`/wish/recommended`의 병목을 점검하니 목록 API보다 이미지가 컸다(이슈 #269).

- 목록 API: 전체 57ms (배포 서비스, Network 탭 1회)
- 상품 이미지: 720×720 PNG, 장당 340~380KB. 샘플 1장(383,583B)은 WebP 720px 품질 80에서 18,774B, 품질 75에서 15,752B (sharp 변환)
- 원본은 팀 S3 `botem-images`의 `product/` 아래에 있고 응답에 `Cache-Control`이 없다
- 상품 추천 이미지 교체가 2026-12-07 주에 예정돼 있다. 백엔드에 **WebP + 새 URL**로 전달해 달라고 요청한다
- Vercel은 무료(Hobby) 요금제다

## 결정

`WishCard`와 펀딩 진행 카드의 상품 썸네일(`ProductInfo`, 2026-12-01 이슈 #277에서 추가)에서 **S3 `botem-images`의 `product/` 이미지만** `next/image` 최적화를 적용하고, `minimumCacheTTL`을 31일(`2678400`)로 둔다. 그 밖의 외부 이미지는 기존처럼 `unoptimized`다.

## 근거

- FE만으로 지금 적용할 수 있다. 교체 일정이나 백엔드 작업을 기다리지 않는다
- 도메인이 한 곳이라 `remotePatterns`를 경로까지 좁힐 수 있다. 목 데이터의 외부 샘플처럼 설정하지 않은 주소를 최적화하면 렌더 중 에러가 나므로([next_image_unconfigured_host_error.md](../learnings/next_image_unconfigured_host_error.md)) 대상을 주소로 가른다
- 원본에 `Cache-Control`이 없어 `minimumCacheTTL`이 만료 주기가 된다. 만료 뒤 재변환도 사용량에 잡힌다. 상품 70개 × 폭 약 8종(`WishCard` 약 4종 + 60px 썸네일의 64·96·128·256, 겹치지 않는다고 가정)이면 월 변환이 기본값(4시간)에서는 최악 약 100,000회, 31일에서는 약 560회다(계산). Hobby 한도는 월 5,000회([Vercel 문서](https://vercel.com/docs/image-optimization/limits-and-pricing), 2026-11-12 갱신본)

### 감수하는 것

- 같은 URL의 원본을 바꾸면 최대 31일 동안 이전 이미지가 보인다. Next에는 캐시 무효화 수단이 없다. **이미지를 바꿀 때는 URL(파일 이름)을 바꾼다**
- Hobby 한도는 계정 전체가 함께 쓴다. 넘으면 요금은 없지만 새로 변환해야 하는 이미지가 402로 실패하고, 대개 30일을 기다려야 한다. 두 화면 모두 이미지 `onError`에서 원본(`unoptimized`)으로 다시 받는다([useOptimizedImage.ts](../../src/hooks/useOptimizedImage.ts)). 이때는 최적화 전처럼 큰 원본이 내려가고 실패한 요청이 한 번 더 생긴다
- 캐시에 없는 이미지의 첫 요청은 변환 시간만큼 느리다

## 버린 대안

- **원본만 WebP로 교체** — 코드·사용량 한도 없이 모든 화면에 적용돼 단순하다. 교체 시점이 FE 밖에 있어 지금은 택하지 않았다
- **같은 S3 키에 덮어쓰기** — `.png` 이름에 WebP가 들어가고 원본이 사라진다
- **모든 외부 이미지 최적화** — 허용 도메인을 넓혀야 하고 사용량이 예측되지 않는다
- **홈에서 목록 미리 가져오기, 카테고리 클라이언트 필터** — 줄일 수 있는 API 시간이 약 57ms라 보류

## 영향

- 최적화 대상 경로는 [productImage.ts](../../src/constants/productImage.ts) 한 곳에서 정한다. `next.config.ts`와 화면이 같은 값을 쓴다
- 쿼리 문자열이 붙은 주소는 대상이 아니다. 대상이 아니면 원본을 그대로 보여준다
- `WishCard`를 쓰는 홈 위시 목록에도 적용된다. 상품 상세 화면은 그대로다
- 최적화 여부 판단은 [useOptimizedImage.ts](../../src/hooks/useOptimizedImage.ts)에 모았다. 이미지로 저장하는 카드(`FundingBragCard`)는 원본 그대로다 ([share_page_hidden_card_lcp.md](../troubleShootings/share_page_hidden_card_lcp.md))
- **다시 볼 때:** 새 WebP 이미지로 교체한 뒤에는 최적화로 줄어드는 양이 작아진다. 전후를 측정해 이 설정을 유지할지 정한다
