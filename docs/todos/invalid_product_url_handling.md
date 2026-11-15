# 유효하지 않은 판매처 링크 처리

## 배경

입력 XSS 방지 PR(#120) CodeRabbit 리뷰 대응 중 나온 지적이다. 위시 상세(`WishDetailContainer`)는 서버가 준 `productUrl`이 http/https가 아니면(`utils/isValidUrl`) 판매처 링크를 열지 않는다. 처음에는 버튼이 눌리는데 아무 반응이 없었다.

일단 `ProductDetailView`에 `sellerDisabled` prop을 추가해 이 경우 판매처 버튼을 비활성화(`disabled`, 흐리게 표시)하는 데까지만 반영했다. 사용자에게 이유는 알려주지 않는다.

## 할 일

- 판매처 버튼이 왜 비활성인지 사용자에게 알리는 방식 결정 (토스트, 버튼 옆 안내 문구, 다이얼로그 중 택1). 디자인 필요
- 비활성 상태의 시각 디자인 확정 (현재는 임시로 `opacity-40`)
- 같은 `isValidUrl` 검증을 쓰는 다른 화면(추천 상품 상세 등)에서도 동일한 처리가 필요한지 확인하고 통일. `ProductDetailView`를 공유하는 곳은 `sellerDisabled`를 넘기지 않으면 기존 동작 그대로다
- 서버가 비정상 URL을 내려주는 경우가 실제로 있는지 백엔드에 확인. 있다면 서버에서 검증하도록 요청하는 쪽이 근본 해결
- 접근성: 비활성 사유를 스크린리더에도 전달할지(`aria-describedby` 등) 검토

## 확인 사항

- 적용 위치: `src/widgets/wish/WishDetailContainer.tsx`, `src/components/ProductDetailView.tsx`
- `DISCONTINUED` 상태 디자인(WishDetailContainer의 TODO)과 함께 정리하면 상품 상세의 비정상 상태 처리를 한 번에 설계할 수 있다
