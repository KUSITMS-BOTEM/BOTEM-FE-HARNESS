# 송금 완료("보냈어요") 후속 처리

## 배경

참여자가 금액 보태기를 제출하면 송금 안내 시트가 뜨고, 완료 버튼이 `POST /api/fundings/share/{shareKey}/contributions/{contributionId}/transfer-sent`를 호출한다 (`useContributionFlow.completeTransfer`). 이 API를 호출하는 곳은 지금 이 한 곳뿐이다. 일반·서프라이즈 펀딩이 같은 흐름을 쓴다.

## 할 일

- **`REJECTED` 보탬의 "보냈어요" 재전송**: 개설자가 "못 받았어요"를 누른 보탬은 참여자가 같은 API로 다시 "보냈어요"를 눌러 확인 대기로 되돌릴 수 있다. FE는 마이 보탬 시트에서 "못 받았대요"만 표시하고 재전송 동작이 없다. 스웨거의 `GET …/contributions/me`는 `REJECTED` 보탬에 `payoutAccount`를 내려주므로, 송금 안내 시트를 다시 열어 완료 버튼으로 재전송하는 흐름으로 연결할 수 있다(디자인 확인 필요). 결과를 연 뒤에는 `FUNDING_026`이 난다.

## 관련 코드

- [useContributionFlow.ts](../../src/widgets/funding/useContributionFlow.ts)
- [contributionService.ts](../../src/apis/contribution/contributionService.ts)
- [MyBotemSheet.tsx](../../src/widgets/funding/MyBotemSheet.tsx)
