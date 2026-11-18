# 우측 상단 다운로드 아이콘 화면에 이미지 저장 적용

## 배경

서프라이즈 마감 후 개설자 화면(`SurpriseReadySheet`)에서 Figma의 우측 상단 다운로드 아이콘(`ico-download`, `src/assets/icons/icon-download.svg`)을 누르면 흰 카드(`FundingBragCard`)를 사진으로 저장하도록 구현했다. 같은 아이콘이 다른 화면에도 쓰이면 같은 방식으로 이미지 저장이 되어야 한다.

## 할 일

- Figma에서 우측 상단에 다운로드 아이콘이 있는 화면을 찾아 목록으로 정리한다. 현재 코드에서 `IconDownload`를 쓰는 곳은 `SurpriseReadySheet`뿐이다
- 각 화면에서 저장할 영역(카드)을 ref로 지정하고 `saveNodeAsImage(node, filename)`을 호출한다. 구현은 `src/utils/saveNodeAsImage.ts`, 호출 예시는 `src/widgets/funding/SurpriseReadySheet.tsx`
- 저장 영역 바깥 틀에 배경색(`bg-semantic-fill-default`)과 둥근 모서리를 줘서 PNG 배경이 투명하게 비지 않게 한다
- 저장 실패 시 토스트로 알린다. 성공 피드백은 공유창·브라우저 다운로드가 대신한다
- 화면마다 저장 동작을 확인하는 테스트를 추가한다. `saveNodeAsImage`는 mock 처리한다

## 확인 사항

- 상품 이미지가 CORS 헤더 없는 외부 도메인이면 저장된 PNG에서 상품 사진만 빠질 수 있다. 상품 이미지 도메인별로 확인하고, 필요하면 이미지를 프록시하거나 CORS를 허용하는 방법을 정한다
- iOS Safari는 `html-to-image`의 첫 저장에서 이미지가 빠지는 알려진 문제가 있다. 실기기에서 확인한다 (미측정)
- 같은 카드를 여러 화면에서 저장한다면 저장 로직(ref·파일명·실패 토스트)을 훅으로 묶을지 그때 판단한다
