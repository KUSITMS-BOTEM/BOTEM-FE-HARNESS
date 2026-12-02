# 서프라이즈도 선물 인증 결과를 공유 링크로 보여주고, 인증 전에만 공유 화면으로 돌려보낸다

> 작성일: 2026-12-02

## 맥락

[surprise_gift_flow_without_verification.md](surprise_gift_flow_without_verification.md)의 결정 1은 "서프라이즈 받는 사람은 선물 인증을 하지 않는다"였다. 그래서 `/share/{shareKey}/gift`는 서프라이즈를 모두 공유 화면(`/share/{shareKey}`)으로 돌려보냈다. 공개 전 잠금을 이 주소로 우회하지 못하게 하려는 목적이었다.

그 뒤 BOTEM-BE #314에서 서프라이즈 받는 사람도 인증할 수 있게 바뀌었다. 이슈 #309에서 공유 시트가 받는 사람에게도 열리도록 고쳤다. 시트는 "선물 도착 인증이 왔어요"라는 문구로 `/share/{shareKey}/gift` 링크를 공유하고, 닫으면 같은 주소로 이동한다. 그런데 이 주소가 서프라이즈를 공유 화면으로 돌려보내서, 링크를 연 친구도 받는 사람도 인증 결과를 볼 수 없었다(CodeRabbit 지적).

## 결정

`/share/{shareKey}/gift`는 **인증 결과(`giftVerification`)가 없는 서프라이즈만** 공유 화면으로 돌려보낸다. 인증을 마친 서프라이즈는 생일 펀딩처럼 인증 결과 화면을 보여준다.

## 근거

- 공유 상세(`GET /api/fundings/share/{shareKey}`)는 펀딩이 `COMPLETED`이고 인증이 완료됐을 때만 `giftVerification`을 채운다(BE `FundingDetailService.findCompletedGiftVerification`). 인증은 받는 사람이 공개 뒤 선물을 정해야 할 수 있으니, 이 값이 있으면 이미 공개된 펀딩이다. 차단을 풀어도 공개 전 잠금을 우회할 수 없다.
- 시트 문구와 링크가 가리키는 화면이 일치한다. 친구는 생일 펀딩과 같은 경험으로 인증 사진을 본다.
- 감수한 점: 잠금을 지키는 근거가 BE의 "`COMPLETED`일 때만 인증을 내려준다"는 규칙에 기댄다. BE가 공개 전에도 인증 값을 내려주게 바뀌면 이 조건을 다시 봐야 한다.

## 버린 대안

- **시트 문구와 공유 링크를 서프라이즈 공유 화면(`/share/{shareKey}`)에 맞춘다:** 친구는 인증 사진을 볼 수 없고, 받는 사람이 인증한 의미가 공유되지 않는다.
- **`FundingDetailLoader`에서도 서프라이즈의 인증 결과 자동 이동을 연다:** 이번 문제(공유한 링크가 인증 결과로 안 감)와 무관하다. 비로그인 방문자는 로그인 전까지 조회하지 않아 이동 조건을 판단할 수도 없다. 지금은 `hasGiftProof`의 서프라이즈 제외를 그대로 둔다.

## 영향

- 결정 1(서프라이즈는 선물 인증을 하지 않는다)은 이 문서로 대체한다. 결정 2·3(선물을 정한 뒤 "다른 선물 고르기" 숨김, 주최자 송금 시 선물 준비 완료 시점)은 기존 문서에서 유지한다.
- 인증 결과 주소의 분기: [src/app/share/[shareKey]/gift/page.tsx](../../src/app/share/[shareKey]/gift/page.tsx)
- 관련 트러블슈팅: [surprise_gift_verify_share_forbidden.md](../troubleShootings/surprise_gift_verify_share_forbidden.md)
