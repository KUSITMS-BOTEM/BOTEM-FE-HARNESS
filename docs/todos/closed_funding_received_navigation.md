# 받은 서프라이즈 상세(`/surprised/[fundingId]`) 남은 작업

## 배경

마감된 펀딩 목록의 「내가 받았어요」(`RECEIVED`) 서프라이즈 행은 `/surprised/[fundingId]`로 이동한다([received_surprise_detail_route.md](../decisions/received_surprise_detail_route.md)). 화면은 `GET /api/fundings/{id}/surprise`로 조회한 선물 카드와 '롤링페이퍼 보기' 버튼만 둔 최소 구성이다.

## 할 일

- '롤링페이퍼 보기' 버튼 동작 연결(`GET /api/fundings/{id}/rolling-paper`, 현재 onClick 없음. 생일 펀딩 마감 화면과 같이 다른 브랜치에서 작업).
- 화면 제목·문구·선물 카드 구성을 Figma 기준으로 확정(현재는 SurpriseRevealSheet 문구를 따른 임시안).
- 홈 공개 카드(`GET /api/home/surprise-reveals`)와 열기(`POST .../surprise/open`) 연결. 화면은 아직 없다.
- 감사카드 발송 등 받는 사람 액션(`thankCardSent`, `GET .../surprise/thank-card-friends`) 배치.

## 같이 확인할 것

- `RECEIVED`가 서프라이즈 받는 사람만 가리키는지(생일 펀딩의 개설자는 `OPENED`로 보임). Swagger에 명시가 없어 BE 확인이 필요하다.
- 열기 전(`openedAt: null`)에 이 화면으로 들어온 경우 홈 카드로 안내할지.

## 관련 코드

- [ClosedFundingList.tsx](../../src/widgets/funding/ClosedFundingList.tsx)
- [SurpriseDetailContainer.tsx](../../src/widgets/funding/SurpriseDetailContainer.tsx)
- [fundingService.ts](../../src/apis/funding/fundingService.ts)
