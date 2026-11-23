# 조기 마감한 펀딩의 기간 연장 FUNDING_038 오류

## 배경

홈의 `CLOSED_UNOPENED` 카드(조기 마감, 참여자 0명)를 눌러 마감일을 연장하면 `POST /api/fundings/{fundingId}/extension`이 409 `FUNDING_038`(현재 상태에서는 펀딩 기간을 연장할 수 없습니다)을 반환한다. 요청 형식(`{ newDeadline }`)은 스웨거와 일치해 요청 쪽 문제가 아니다.

재현 펀딩(fundingId 12)의 `GET /api/fundings/12/management` 응답은 다음과 같았다.

- `managementState: "CLOSED"`, `earlyClosedAt` 있음, `deadline`은 11/28이라 `remainingDays: 5`(원래 마감일 전)
- `targetReached: false`, `extended: false`, `giftChosen` 해당 없음
- `actions.canExtend: false`

스웨거의 `canExtend` 설명은 "마감 후 목표 미달, 연장하지 않았고 선물을 고르지 않았을 때 true"다. 이 펀딩은 조건을 모두 만족하는데 `false`이므로, 백엔드가 **마감일 전에 조기 마감한 펀딩은 연장 불가**로 판정하는 것으로 추정한다(스웨거에 명시된 내용은 아니다).

## 할 일

- 프론트: 참여자 0명 경로가 `canExtend`를 보지 않고 연장 버튼·시트를 항상 노출한다. `FundingRevealContainer`(`participantCount === 0` 분기)에서 management의 `actions.canExtend`로 연장 버튼 노출을 제한한다. 목표 미달 결과 화면(`FundingResultView`)은 이미 같은 방식이다.
- 백엔드 확인: 조기 마감한 펀딩(마감일 전)도 연장할 수 있어야 하는지 정책을 확인한다. 허용해야 하면 백엔드가 `canExtend`를 `true`로 주도록 수정을 요청한다.
- 프론트를 수정하면 `FundingRevealContainer.test.tsx`에 `canExtend: false`일 때 연장 버튼이 없는 케이스를 추가한다.

## 확인 사항

- 적용 위치: `src/widgets/funding/FundingRevealContainer.tsx`, `src/widgets/funding/FundingRevealEmptyView.tsx`(`canExtend`를 따로 받는지는 미확인)
- 같은 파일에 스테이징된 미커밋 변경이 있다(브랜치 `fix/210-deploy-qa-fixes`). 수정 시 그 위에서 작업한다.
- 정책 확인 전에는 연장 버튼을 숨기면 조기 마감한 사용자가 연장할 방법이 없어진다.
