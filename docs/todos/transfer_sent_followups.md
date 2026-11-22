# 송금 완료("보냈어요") 후속 처리

## 배경

참여자가 금액 보태기를 제출하면 송금 안내 시트가 뜨고, 완료 버튼이 `POST /api/fundings/share/{shareKey}/contributions/{contributionId}/transfer-sent`를 호출한다 (`useContributionFlow.completeTransfer`). 이 API를 호출하는 곳은 지금 이 한 곳뿐이다. 일반·서프라이즈 펀딩이 같은 흐름을 쓴다.

## 할 일

- **`FUNDING_026` 안내**: 개설자가 결과를 열었거나(일반) 서프라이즈 선물 준비를 완료한 뒤에 "보냈어요"를 누르면 서버가 `FUNDING_026`을 반환한다. 송금 안내 시트를 열어 둔 사이에 개설자가 먼저 처리했을 때만 나서 드물다. `src/constants/errorMessages.ts`에 항목이 없어 전역 핸들러가 어떤 문구를 보여주는지 확인하고, 필요하면 "이미 마감 처리돼 송금 확인을 할 수 없어요" 같은 안내를 추가한다. 같은 API의 `FUNDING_028`(송금 전에 보태기가 마감돼 메시지 전용으로 바뀐 참여)도 함께 확인한다.
- **`REJECTED` 보탬의 "보냈어요" 재전송**: 개설자가 "못 받았어요"를 누른 보탬은 참여자가 같은 API로 다시 "보냈어요"를 눌러 확인 대기로 되돌릴 수 있다. FE는 마이 보탬 시트에서 "못 받았대요"만 표시하고 재전송 동작이 없다. 스웨거의 `GET …/contributions/me`는 `REJECTED` 보탬에 `payoutAccount`를 내려주므로, 송금 안내 시트를 다시 열어 완료 버튼으로 재전송하는 흐름으로 연결할 수 있다(디자인 확인 필요). 결과를 연 뒤에는 `FUNDING_026`이 난다.

## 관련 코드

- [useContributionFlow.ts](../../src/widgets/funding/useContributionFlow.ts)
- [contributionService.ts](../../src/apis/contribution/contributionService.ts)
- [MyBotemSheet.tsx](../../src/widgets/funding/MyBotemSheet.tsx)
- [errorMessages.ts](../../src/constants/errorMessages.ts)
