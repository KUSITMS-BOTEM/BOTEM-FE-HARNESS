# 서프라이즈 흐름 고민 사항

## 배경

서프라이즈 흐름의 API 연동이 끝났다. 주최자 쪽은 선물 준비(쿠팡 구매·송금)까지, 받는 사람 쪽은 공개 → 결과(차액으로 구매·다른 선물 고르기) → 고마운 친구·감사카드까지다. 다만 백엔드 변경을 기다리는 부분과, 정하지 못하고 넘어간 부분이 남아 있다. 결정한 내용은 [decisions/surprise_gift_flow_without_verification.md](../decisions/surprise_gift_flow_without_verification.md)에 있다.

## 백엔드 반영 확인

백엔드가 2026-11-24에 아래처럼 정리했다. 받는 사람이 `gift-choice`로 선물을 고르는 시점에 서프라이즈 펀딩이 완료된다.

- **서프라이즈 `gift-choice` 후 인증 대기 제외:** 서프라이즈만 `giftVerificationId: null`로 응답하고, 홈 "인증할 선물" 배너·인증 목록·`pendingCount`에서 뺀다. 생일 펀딩은 기존 인증 대기 흐름 그대로다. 프론트는 이미 `number | null`로 받는다. 남은 일: Swagger로 응답을 다시 확인하고, 이미 인증 대기로 들어간 서프라이즈 데이터가 정리됐는지 본다.
- **선물 선택 후 서프라이즈 상태값:** `displayStatus`는 `COMPLETED`가 된다. 프론트 타입(`FundingDisplayStatus`)에 이미 있는 값이고, 지금은 `displayStatus`로 분기하는 화면이 없어 고칠 코드가 없다. 홈 카드나 마감 목록에서 이 값을 쓰게 되면 그때 분기를 추가한다.

## 확인이 필요한 것

- **실서버 흐름:** 지금까지는 MSW로만 확인했다. 공개 → 차액으로 구매(쿠팡 탭 열림) → 다시 진입 시 "다른 선물 고르기" 숨김, 그리고 주최자 송금 → 완료하기 → 선물 준비 완료 시트를 실서버에서 직접 눌러 본다.
- **"기존 선물" 행:** 다른 선물 고르기 화면의 "기존 선물" 행은 받는 사람 위시 중 이 펀딩에 쓰이는(`FUNDING` 상태) 위시가 있어야 누를 수 있다. 서프라이즈 상품이 받는 사람 위시에 그렇게 잡히는지 실서버에서 확인한다.
- **결과 화면 "24시간 안에 구매 후 인증해 주세요" 문구:** 디자인 결정이라 그대로 두었다. 하지만 서프라이즈는 인증이 없어져서 문구와 실제 흐름이 맞지 않는다. 디자인과 한 번 더 확인한다.
- **쿠팡 안내 판매자명 중복:** [SurpriseGiftCoupangGuide.tsx](../../src/widgets/funding/SurpriseGiftCoupangGuide.tsx)에 "브랜드샵"이 하드코딩돼 있어, 판매자명에 이미 "브랜드샵"이 들어 있으면 두 번 붙는다. 처리 방식을 정한다.

## 품질 검사에서 미룬 것 (낮음)

- **공개 시각 판단:** [FundingDetailContainer.tsx](../../src/widgets/funding/FundingDetailContainer.tsx)는 화면에 들어온 순간에만 공개 시각 경과를 판단한다. 화면을 켜 둔 채 공개 시각이 지나면 새로고침 전까지 버튼이 비활성이다.
- **공개 상세 무효화 범위:** 선물 선택·상품 변경 후 `surpriseRevealQueryKey`로 무효화하면, 같은 앞부분 키를 쓰는 선물 준비·고마운 친구 조회도 함께 다시 불러온다. 동작은 맞고 요청만 늘어난다. 필요하면 `exact: true`를 준다.
- **구매 버튼 연타:** [SurpriseResultContainer.tsx](../../src/widgets/funding/SurpriseResultContainer.tsx)와 [FundingGiftChangeWishContainer.tsx](../../src/widgets/funding/FundingGiftChangeWishContainer.tsx)의 구매 버튼은 클릭 즉시 잠그지 않는다. 같은 프레임 연타면 빈 탭이 두 개 열릴 수 있다. 화면에 남는 버튼이라 [tanstack_query.md](../../.claude/rules/tanstack_query.md) 「중복 클릭 방지」대로 요청이 끝나면 푼다.
- **다운로드 아이콘 문서:** [download_icon_image_save_rollout.md](download_icon_image_save_rollout.md)는 `SurpriseReadySheet`가 다운로드 아이콘을 쓴다고 적고 있다. 이번 변경으로 빠졌으니 문서를 고친다.

## 관련 코드

- [SurpriseResultContainer.tsx](../../src/widgets/funding/SurpriseResultContainer.tsx) / [SurpriseResultView.tsx](../../src/widgets/funding/SurpriseResultView.tsx)
- [SurpriseGiftContainer.tsx](../../src/widgets/funding/SurpriseGiftContainer.tsx)
- [useGiftChangeSource.ts](../../src/widgets/funding/useGiftChangeSource.ts)
- [fundingService.msw.ts](../../src/apis/funding/fundingService.msw.ts)
