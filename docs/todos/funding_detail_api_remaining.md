# 펀딩 상세·결과 화면의 남은 API 연결

## 배경

개설자 펀딩 상세(surprise·owner)는 펀딩 관리 API(`GET /api/fundings/{id}/management`)에 연결됐다. 조기 마감(`POST /api/fundings/{id}/close`)도 연결됐다 (이슈 #191). 하지만 응답에 없는 값은 아직 `FundingDetailView`의 `MOCK_FUNDING`·`MOCK_MISSING_FIELDS`를 쓴다. 결과 화면의 연장·선물 변경은 service 함수만 있고 화면에는 연결되지 않았다.

## 할 일

- **확인 대기 입금 목록**: 개설자의 확인 대기 입금 목록 API가 나오면 `MOCK_FUNDING.deposits`를 교체한다. 그 전이라도 건수(`unconfirmedCount`)는 관리 응답의 `pendingContributionCount`로 맞출 수 있다. 지금은 목 3건으로 고정이라 프로필 알림 점이 항상 켜지고, BotemPopup·DepositConfirmSheet에 가짜 입금이 보인다.
- **받는 사람 이름(`hostName`)**: guest 화면 문구와 개설자 화면 BotemPopup의 `ownerName`에 쓰인다. 공유용 상세 API에 받는 사람 이름 추가를 요청할 예정이다.
- **송금 계좌(`account`)**: guest 보탬(`FundingPasswordSheet`) 전용이다. 공유용 상세 API의 송금 계좌로 교체한다.
- **마감일 연장**: `fundingService.extendFunding`(`POST /api/fundings/{id}/extension`)은 있다. mutation 훅을 만들어 `FundingResultContainer`의 `FundingExtendSheet` `onExtend`에 연결하고, 성공 시 결과·관리·홈 캐시를 무효화한다.
- **선물 변경**: `/funding/{id}/change-gift` 라우트가 아직 없다. 화면을 만들 때 `fundingService.changeFundingProduct`(`PATCH /api/fundings/{id}/product`)를 연결한다.

각 항목은 코드에 `TODO(API)` 주석으로도 남아 있다. 완료하면 주석과 이 문서의 항목을 함께 지운다.

## 관련 코드

- [FundingDetailView.tsx](../../src/widgets/funding/FundingDetailView.tsx)
- [toFundingDetailViewData.ts](../../src/utils/funding/toFundingDetailViewData.ts)
- [FundingResultContainer.tsx](../../src/widgets/funding/FundingResultContainer.tsx)
- [fundingService.ts](../../src/apis/funding/fundingService.ts)
