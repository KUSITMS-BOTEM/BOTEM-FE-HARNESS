# 선물 인증 화면의 참여자 0명 문구 처리

## 배경

`/quality-review`(feat/163 브랜치)에서 나온 지적이다. 마감 후 선물 인증 화면(`FundingGiftProofView`)은 `친구 {contributorCount}명의 보탬으로 …` 문구를 그대로 렌더한다. 목표금액 달성이나 기간 마감이 참여자 0명으로도 일어날 수 있다면 "친구 0명의 보탬으로 … 완성!"처럼 어색한 문구가 나온다. 지금은 `FundingShareContainer`의 mock 데이터(`friends.length`)를 쓰고 있어 드러나지 않는다.

## 할 일

- 0명 참여로도 인증 화면에 들어올 수 있는지 기획·백엔드에 확인
- 가능하다면 0명일 때 별도 문구(예: 참여자 언급 없이 선물 완성 안내)를 디자인과 정한 뒤 `FundingGiftProofView`에 분기 추가
- 분기를 추가하면 `FundingGiftProofView.test.tsx`에 0명 케이스 추가

## 확인 사항

- 적용 위치: `src/widgets/funding/FundingGiftProofView.tsx`, 값을 넘기는 곳은 `src/widgets/funding/FundingShareContainer.tsx`
- 선물 인증 API 연동 시(`hasGiftProof` TODO(API))에 함께 확인하면 효율적이다
