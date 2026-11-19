# 일반 펀딩 개설 완료 화면 연결

## 배경

펀딩 열기 확인 시트에서 `POST /api/fundings`가 성공하면 지금은 완료 화면 없이 `/home`으로 이동한다. 일반 펀딩의 개설 완료 화면 Figma가 아직 나오지 않았기 때문이다 (이슈 #179).

`FundingOpenCompleteSheet`는 서프라이즈 variant와 `recipientName`을 전제로 만들어져 있어 일반 펀딩에는 그대로 쓸 수 없다.

## 할 일

- 일반 펀딩 개설 완료 화면 Figma가 확정되면 `FundingOpenCompleteSheet`에 일반 variant를 추가하고, [FundingOpenSheet.tsx](../../src/widgets/funding/FundingOpenSheet.tsx)의 `handleConfirm`에서 `router.push("/home")`을 완료 시트 오픈으로 교체한다 (코드에 `TODO(디자인)` 주석이 있다).
- 응답의 `fundingId`·`shareUrl`을 활용한다 (공유 버튼, 닫을 때 `/funding/{fundingId}` 이동 등 — 디자인에 따라 결정).
- 서프라이즈 개설은 `POST /api/fundings/surprise`로 별도 작업이라 이 문서 범위가 아니다. `MOCK_FUNDING_ID`와 서프라이즈 쪽 `TODO(API)`는 그때 정리한다.

## 관련 코드

- [FundingOpenSheet.tsx](../../src/widgets/funding/FundingOpenSheet.tsx)
- [FundingOpenCompleteSheet.tsx](../../src/widgets/funding/FundingOpenCompleteSheet.tsx)
- [useCreateFundingMutation.ts](../../src/hooks/mutations/funding/useCreateFundingMutation.ts)
