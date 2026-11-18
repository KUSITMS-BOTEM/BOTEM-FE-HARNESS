# 선물 인증 배너 형태를 어디서 정하고, 인증 완료 후 목록을 언제 다시 받나

> 작성일: 2026-11-19

## 맥락

홈 선물 인증 배너는 "서비스에 들어올 때(로그인할 때)마다 첫 1회는 카드형(HOME-PG-001(3)), 그 이후엔 상단 고정형(HOME-PG-001(3)-2)"으로 보여야 한다. 인증 대상 목록·배너는 `GET /api/home/gift-verifications`(+`/banner`)로 받고, 인증 화면(`/funding/[fundingId]/verify`, FUND-PG-013)은 같은 목록에서 대상을 찾아 그린다.

품질 리뷰에서 두 문제가 나왔다.

1. 형태를 배너 레이어(`GiftVerificationBannerLayer`) 마운트 시점에 정했더니, 레이어가 펀딩 탭에서만 마운트돼 **위시 탭에 다녀오기만 해도 카드형이 고정형으로 바뀌었다.**
2. 인증 완료 직후 목록을 바로 무효화·재조회하면 인증 화면이 구독 중인 목록에서 대상이 빠져, **홈으로 넘어가기 전에 "인증할 선물이 없어요"가 깜빡이고**, 성공과 동시에 `isPending`이 풀려 **이미 완료된 인증을 다시 보낼 수 있었다.**

## 결정

- **"한 번 봤다" 기록은 `sessionStorage`**(`giftVerificationBanner:cardShown`·`:dismissed`, [giftVerificationBannerStorage.ts](../../src/utils/home/giftVerificationBannerStorage.ts))에 두고, 카카오 로그인 성공 시 초기화한다. 카드형이 **실제로 보였을 때만** 기록한다.
- **형태(card/pinned)는 `HomeContainer`에서 한 번 정한다**(`useGiftVerificationBannerVariant`). 홈 화면이 살아 있는 동안(탭 전환 포함) 바뀌지 않고, 홈을 나갔다 다시 들어오면(재마운트) 고정형이 된다. 닫기(X) 여부는 레이어가 마운트될 때마다 저장소에서 다시 읽는다.
- **인증 완료 시 목록·배너는 `invalidateQueries({ refetchType: "none" })`로 오래됨 표시만** 하고, 홈 진입(마운트) 때 다시 받는다. 홈 펀딩 카드(`["home","fundings"]`)는 인증 화면에서 구독되지 않으므로 기본 무효화 그대로 둔다.
- **제출 버튼은 `isPending || isSuccess` 동안 잠근다** — 성공 후 홈으로 넘어가는 사이 재요청을 막는다.

## 근거

- "로그인할 때마다 1회"는 탭 세션 단위로 보는 게 사용자 체감과 맞고, accessToken이 메모리에만 있어 새 탭 = 사실상 새 진입이다. localStorage는 토큰이 살아 있는 동안 영원히 1회가 돼 의도와 어긋난다.
- 형태는 "이번 홈 진입"의 속성이라, 진입 단위로 살아 있는 컴포넌트(HomeContainer)가 들고 있어야 한다. 탭 컴포넌트에 두면 탭 토글이 곧 재진입처럼 취급된다.
- `refetchType: "none"`은 변경 2줄로 깜빡임의 원인(구독 중 재조회)만 정확히 제거하고, 다른 진입 경로로 완료돼도 다음 홈 진입 때 갱신이 보장된다.
- 트레이드오프: 인증 화면에 머무는 동안 캐시의 목록은 실제와 다른(완료 건 포함) 상태다. 화면이 곧 홈으로 이동하므로 감수한다.

## 버린 대안

- **localStorage에 기록** — 로그인 유지 중엔 다시 카드형이 안 떠 "로그인할 때마다"와 어긋난다.
- **모듈 변수로 형태 캐시** — SPA 안에서 다른 화면에 갔다 홈으로 돌아와도 카드형이 유지돼 "이후엔 고정형"이 깨진다.
- **레이어를 탭 분기 밖으로 올리기** — 위시 탭에서 배너를 어떻게 할지까지 정해야 해 구조 변경이 더 크다.
- **제출 시점 대상을 state로 스냅샷해 화면 유지** — 동작은 하지만 재조회 자체는 그대로 일어나 불필요한 요청과 상태가 늘어난다.
- **성공 시 먼저 홈으로 이동하고 무효화는 홈에 맡기기** — 훅의 무효화를 빼면 다른 경로로 완료했을 때 갱신 보장이 약해진다.

## 영향

- 배너 형태를 바꾸는 조건을 손댈 때는 [useGiftVerificationBannerSession.ts](../../src/hooks/useGiftVerificationBannerSession.ts)와 [HomeContainer.tsx](../../src/widgets/home/HomeContainer.tsx)를 함께 본다. 레이어([GiftVerificationBannerLayer.tsx](../../src/widgets/home/GiftVerificationBannerLayer.tsx))에서 형태를 다시 계산하지 않는다.
- 인증 완료 후 무효화 동작은 [useCompleteGiftVerificationMutation.ts](../../src/hooks/mutations/gift-verification/useCompleteGiftVerificationMutation.ts) 테스트("다시 받지 않고 오래됨 표시만")가 고정한다.
- 같은 패턴(제출 화면이 구독 중인 목록에서 자기 대상이 빠지는 변경)이 다른 곳에도 생기면 이 기록을 참고한다. 아직 `.claude/rules/`로 승격하지 않았다.
