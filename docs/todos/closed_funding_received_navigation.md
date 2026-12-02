# 받은 서프라이즈 상세(`/surprised/[fundingId]`) 남은 작업

## 배경

마감된 펀딩 목록의 「내가 받았어요」(`RECEIVED`) 서프라이즈 행은 `/surprised/[fundingId]`로 이동한다([received_surprise_detail_route.md](../decisions/received_surprise_detail_route.md)). 화면은 `GET /api/fundings/{id}/surprise`로 조회한 선물 카드와 '롤링페이퍼 보기' 버튼만 둔 구성이다.

화면 제목·문구·선물 카드 구성은 디자인팀이 현재 구현을 그대로 확정했다(Figma 수정 없음, 이슈 #318). 감사카드 발송 액션(`thankCardSent`)과 열기 전(`openedAt: null`) 진입 안내도 추가하지 않기로 했다. 받는 사람 액션은 홈 공개 카드의 `SurpriseRevealContainer`에 이미 연결돼 있다.

## 남은 확인

- `RECEIVED`가 서프라이즈 받는 사람만 가리키는지(생일 펀딩의 개설자는 `OPENED`로 보임). Swagger에 명시가 없어 BE 확인이 필요하다. 다른 `RECEIVED` 펀딩이 있다면 `ClosedFundingList`의 이동 조건(`relationship === "RECEIVED" && fundingType === "SURPRISE"`)이 맞는지 다시 본다.

## 관련 코드

- [ClosedFundingList.tsx](../../src/widgets/funding/ClosedFundingList.tsx)
- [SurpriseDetailContainer.tsx](../../src/widgets/funding/SurpriseDetailContainer.tsx)
- [fundingService.ts](../../src/apis/funding/fundingService.ts)
