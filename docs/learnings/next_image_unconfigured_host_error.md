# 외부 이미지 URL을 next/image에 그대로 넘기면 렌더링 중 에러가 나 error.tsx로 이동한다

> 작성일: 2026-11-11
> 브랜치: `feat/75-open-funding-bottom-sheet`
> 결론: **`next.config`에 `images.remotePatterns`가 없는 동안, 외부 URL을 렌더링하는 `<Image>`에는 `unoptimized`를 붙인다**

> 2026-11-30 갱신: S3 `botem-images`의 `product/` 경로만 `remotePatterns`에 등록해 `WishCard`에서 최적화한다. 그 밖의 주소는 위 결론대로 `unoptimized`다. 근거는 [product_image_optimization.md](../decisions/product_image_optimization.md)
>
> 2026-12-02 갱신: 원본이 WebP로 바뀌어 위 `remotePatterns`를 삭제했다. 다시 위 결론대로 모든 외부 이미지에 `unoptimized`를 붙인다

## 증상 / 문제

펀딩 열기 바텀시트에서 위시 목록이 스켈레톤으로 보이다가, 데이터가 도착하는 순간 `error.tsx`로 이동했다.
네트워크 요청 자체는 성공했다(MSW 200).

## 원인 / 패턴

- `next/image`는 `next.config`의 `images.remotePatterns`에 등록되지 않은 호스트의 URL을 최적화하려 하면 **렌더링 중에 에러를 던진다.** 이미지만 깨지는 게 아니라 컴포넌트 트리 전체가 에러 바운더리(`error.tsx`)로 넘어간다.
- 이 프로젝트는 `remotePatterns`가 없고, 상품 이미지는 MSW 목(picsum.photos)과 실제 백엔드(쿠팡 등 외부 도메인)에서 오는 임의의 외부 URL이다.
- 기존 `WishCard`·`ProductDetailView`·`FundingCard`는 모두 `unoptimized`를 붙여 이 문제를 피하고 있었다. `List`의 `type="product"` 썸네일만 빠져 있었다.
- 스켈레톤이 먼저 보인 이유: 에러는 데이터가 도착해 이미지가 처음 렌더링되는 시점에 발생하기 때문이다.

## 배제한 가설

- API 호출 실패: 요청은 성공했고, 조회 훅은 `skipGlobalError`와 에러 UI를 갖고 있어 `error.tsx`로 가지 않는다.

## 결론 및 참고

- 수정: `src/components/List.tsx`의 `<Image>`에 `unoptimized` 추가. 기존 이미지 컴포넌트와 같은 방식이다.
- 단위 테스트(jsdom)는 `next/image`를 `<img>`로 목킹하므로 이 에러를 재현하지 못한다. 회귀는 브라우저에서만 잡힌다.
- 근본 해결은 허용할 이미지 도메인을 정해 `images.remotePatterns`를 설정하는 것이다(팀 결정 필요). 그 전까지는 새 컴포넌트에서 외부 이미지를 쓸 때마다 `unoptimized`를 확인한다.
