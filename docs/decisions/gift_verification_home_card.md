# 선물 인증 안내를 배너·바텀시트 대신 홈 펀딩 카드로 띄운다

> 작성일: 2026-11-29

## 맥락

선물 인증 디자인이 바뀌었다(이슈 #254). 펑 공개를 마친 생일 펀딩은 홈 카드 자리에 그대로 남아 "선물 인증하러가기" 버튼과 "선물을 구매했나요?" 말풍선을 보여 주고, 탭하면 "{상품명}을 구매했나요?" 모달에서 아니오는 결과 화면(`/funding/[fundingId]/result`), 예는 인증 화면(`/funding/[fundingId]/verify`)으로 간다.

이 카드는 목표 금액·참여자 프로필·달성률까지 보여야 한다. 하지만 홈 카드 API(`GET /api/home/fundings`)에는 '공개 후 인증 전' 상태가 없고, 인증 대상 API(`GET /api/home/gift-verifications`)에는 그 값들이 없다.

## 결정

- 홈 카드 API의 `cardType`에 `OPENED_UNVERIFIED`를 추가해 달라고 BE에 요청하고, FE는 이 계약을 먼저 타입·MSW 목(`VERIFY_PENDING` 시나리오)으로 반영해 구현한다. 인증을 마치면 카드가 빠지도록 인증 완료 시 홈 카드를 무효화한다.
- 기존 선물 인증 배너(카드형·고정형)와 인증 목록 바텀시트는 카드로 대체하고 지운다. [gift_verification_banner_session_and_refetch.md](gift_verification_banner_session_and_refetch.md)의 배너 형태·세션 기록 결정은 무효다. 인증 완료 시 인증 목록을 `refetchType: "none"`으로 오래됨 표시만 하는 결정은 그대로 유지한다.
- 모달의 '아니오'는 닫기가 아니라 화면 이동이라 ESC가 '아니오'로 처리되면 안 된다. `Dialog`에 `onDismiss`(선택)를 두고 ESC는 닫기만 한다.

## 근거

- 디자인이 홈 카드와 같은 정보(목표 금액·프로필·달성률)를 요구해, 인증 대상 API로 만들면 값을 지어내거나 디자인을 바꿔야 한다. 카드 데이터는 홈 카드 API 한 곳에서 오는 게 맞다.
- 같은 안내를 카드와 배너 두 곳에 띄우면 흐름이 둘로 갈린다. 카드 → 구매 확인 → 결과·인증 화면 하나만 남긴다.
- 트레이드오프: BE 배포 전까지 실서버에서는 카드가 뜨지 않아 선물 인증 진입로가 홈에서 사라진다(MSW로만 확인 가능). BE 반영 후 함께 배포해야 한다.

## 버린 대안

- **인증 대상 API로 카드 만들기** — 목표 금액·프로필이 없어 디자인과 달라지고, 달성률은 100%로 지어내야 한다.
- **배너·바텀시트 유지 + 카드 추가** — 같은 안내 진입로가 둘이 된다.
- **모달 '아니오'를 닫기로 두고 별도 버튼으로 결과 화면 이동** — 디자인과 다르다.

## 영향

- 홈 카드 타입 매핑은 [toFundingCardData.ts](../../src/utils/home/toFundingCardData.ts)의 `verify`, 카드 연출은 [FundingCardCompleteFx.tsx](../../src/widgets/home/FundingCardCompleteFx.tsx)의 `tooltip` 분기, 모달은 [HomeFundingTab.tsx](../../src/widgets/home/HomeFundingTab.tsx)에 있다.
- 서프라이즈도 받는 사람이 선물을 정하면 인증 대기가 되어 받는 사람 홈에 이 카드가 뜬다([surprise_gift_proof_share_link.md](surprise_gift_proof_share_link.md)). 결과·인증 화면 경로만 `/surprised/{fundingId}`로 다르다.
