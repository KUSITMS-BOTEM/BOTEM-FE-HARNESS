# 서프라이즈 흐름 고민 사항

## 배경

서프라이즈 흐름의 API 연동이 끝났다. 주최자 쪽은 선물 준비(쿠팡 구매·송금)까지, 받는 사람 쪽은 공개 → 결과(차액으로 구매·다른 선물 고르기) → 고마운 친구·감사카드까지다. 받는 사람은 선물을 정한 뒤 인증까지 한다([decisions/surprise_gift_proof_share_link.md](../decisions/surprise_gift_proof_share_link.md)). 남은 것은 실서버 확인이다. 결정한 내용은 [decisions/surprise_gift_flow_without_verification.md](../decisions/surprise_gift_flow_without_verification.md)에 있다.

## 확인이 필요한 것

- **실서버 흐름:** 지금까지는 MSW로만 확인했다. 공개 → 차액으로 구매(쿠팡 탭 열림) → 다시 진입 시 "다른 선물 고르기" 숨김, 그리고 주최자 송금 → 완료하기 → 선물 준비 완료 시트를 실서버에서 직접 눌러 본다.
- **"기존 선물" 행:** 다른 선물 고르기 화면의 "기존 선물" 행은 받는 사람 위시 중 이 펀딩에 쓰이는(`FUNDING` 상태) 위시가 있어야 누를 수 있다. 서프라이즈 상품이 받는 사람 위시에 그렇게 잡히는지 실서버에서 확인한다.

## 관련 코드

- [SurpriseResultContainer.tsx](../../src/widgets/funding/SurpriseResultContainer.tsx) / [SurpriseResultView.tsx](../../src/widgets/funding/SurpriseResultView.tsx)
- [SurpriseGiftContainer.tsx](../../src/widgets/funding/SurpriseGiftContainer.tsx)
- [useGiftChangeSource.ts](../../src/widgets/funding/useGiftChangeSource.ts)
- [fundingService.msw.ts](../../src/apis/funding/fundingService.msw.ts)
