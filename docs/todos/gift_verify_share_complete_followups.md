# 선물 도착 인증 공유 완료 화면 후속 처리

## 배경

선물 도착 인증을 보낸 뒤 뜨는 공유 시트(`GiftVerifyShareSheet`)에서 "친구에게 공유하기"로 기기 공유창을 열어 링크를 보내면, 시트를 닫고 "보태준 친구들에게 선물 도착 인증을 보냈어요!" 완료 화면을 보여준다. X·완료하기는 `/home`으로 `replace`한다. 완료 여부는 `useShareLink.share()`가 `navigator.share`가 resolve됐을 때만 `true`를 돌려주는 것으로 판단하며, 컨테이너의 로컬 state(`isShared`)로 들고 있다.

단위 테스트(공유 성공·취소, 완료하기·X 이동)는 있지만 실제 기기의 공유창으로는 확인하지 않았다.

## 할 일

- **실기기 확인**: iOS Safari·Android Chrome·카카오톡 인앱 브라우저에서 공유창으로 보낸 뒤 완료 화면이 뜨는지, 공유창을 그냥 닫았을 때 시트에 남는지 확인한다. `navigator.share`가 언제 resolve되는지(공유 대상 앱에서 전송을 마친 뒤인지, 대상을 고른 즉시인지)는 브라우저마다 다를 수 있어 직접 봐야 한다. 공유창은 HTTPS에서만 뜨므로 배포 프리뷰나 HTTPS 로컬 환경에서 확인한다.
- **공유창 없는 환경의 동작 확정**: 데스크탑이나 `navigator.share`를 지원하지 않는 인앱 브라우저에서는 링크만 복사하고(토스트) 완료 화면으로 넘어가지 않는다. 이 경우 시트를 닫으면 기존대로 `/share/{shareKey}/gift`로 간다. 링크 복사도 "보냈다"로 보고 완료 화면을 보여줄지 기획과 정한다.
- **완료 화면 디자인 대조**: 별 그래픽은 Figma를 직접 확인하지 않고 위시 요청 완료 화면과 같은 `HeroMotion`(별·사각형·컨페티·바닥 그림자)을 재사용했다. 제목 폰트(`a2z`)·간격·모션이 Figma와 같은지 디자이너와 확인한다.
- **공유를 취소했을 때 시트 뒤 화면**: 인증 완료 시 인증 대상 목록을 `refetchType: "none"`으로 무효화(stale 표시)만 한다. 공유창에서 돌아올 때 창 포커스 재조회가 일어나면 이미 인증한 펀딩이 목록에서 빠져, 시트 뒤 화면이 "인증할 선물이 없어요"로 바뀔 수 있다(완료 화면은 이 분기보다 먼저 보므로 영향 없음). 실기기에서 실제로 보이는지 확인하고, 보이면 인증을 마친 뒤에는 작성 화면 대신 고정된 배경을 보여주는 등의 처리를 검토한다.
- **새로고침 시 상태 유실**: 완료 화면과 공유 시트 모두 메모리 상태(`isShared`, mutation `isSuccess`)에만 의존해, 새로고침하면 "인증할 선물이 없어요" 화면이 된다. 이 화면에도 "홈으로 가기"가 있어 막히지는 않으므로 우선순위는 낮다. 필요하면 처리한다.

## 관련 코드

- [FundingGiftVerifyContainer.tsx](../../src/widgets/funding/FundingGiftVerifyContainer.tsx)
- [GiftVerifyShareSheet.tsx](../../src/widgets/funding/GiftVerifyShareSheet.tsx)
- [useShareLink.ts](../../src/hooks/useShareLink.ts)
- [useCompleteGiftVerificationMutation.ts](../../src/hooks/mutations/gift-verification/useCompleteGiftVerificationMutation.ts)
- [HeroMotion.tsx](../../src/components/effects/hero-motion/HeroMotion.tsx)
