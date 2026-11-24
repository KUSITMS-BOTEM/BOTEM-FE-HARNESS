# 선물 도착 인증 공유 완료 판정은 Web Share 결과만 믿고, Android 오판은 감수한다

> 작성일: 2026-11-25

## 맥락

선물 도착 인증 공유 시트(`GiftVerifyShareSheet`)의 Figma 흐름은 "친구에게 공유하기 → 시스템 공유창 → 카카오톡 친구 선택 → **보내기** 누르면 완료 화면 / **그냥 돌아오면** 공유 시트로 복귀"다. FE가 알 수 있는 신호는 `navigator.share()`가 성공했는지, `AbortError`로 끝났는지뿐이다. 이 신호가 얼마나 정확한지는 플랫폼마다 다르다.

- iOS Safari: 공유 확장(카톡 친구 선택 화면)이 보냈는지 취소했는지 결과를 WebKit에 넘겨준다. 보내면 resolve, 취소하면 `AbortError`라서 Figma 흐름과 맞는다 (WebKit 동작 기준 판단, 실기기 카톡 확인은 아직 안 함)
- Android Chrome: 공유 대상 앱을 **고르는 순간** resolve된다. 카톡에서 보내지 않고 돌아와도 성공으로 처리된다
- 데스크톱·Web Share 미지원 인앱: 공유창 없이 링크 복사로 넘어가며 `false`를 반환한다

## 결정

지금 구현(`navigator.share` resolve → 완료 화면, `AbortError`·링크 복사 → 공유 시트 유지)을 유지한다. iOS에서만 Figma 흐름대로 동작하는 것을 목표로 하고, Android에서 "그냥 돌아와도 완료 화면이 뜨는" 오판은 알려진 한계로 감수한다.

## 근거

- 백엔드 작업 없이 FE만으로 끝난다
- 시스템 공유창이라 카카오톡 외 경로(메시지·AirDrop 등)도 그대로 쓸 수 있다
- 오판해도 피해가 작다. 완료 화면에는 "보냈어요" 문구가 뜨지만 인증은 이미 서버에 저장되어 있고, 친구는 인증 결과 링크로 언제든 볼 수 있다

## 버린 대안

- **카카오 JS SDK `Kakao.Share` + 카카오톡 공유 웹훅** — 실제로 보냈을 때만 카카오가 우리 서버로 콜백을 보내 주므로 Android에서도 정확하다. 하지만 백엔드 웹훅 엔드포인트와 카카오 콘솔 등록, 카톡에서 돌아온 뒤 서버에 결과를 다시 묻는 과정이 필요하다. 공유 경로도 카카오톡 하나로 좁아진다
- **링크 복사 성공도 완료로 처리** — 데스크톱에서도 완료 화면이 보이지만, 복사만으로는 실제 공유 여부를 더 알 수 없어서 채택하지 않았다

## 영향

- 공유 결과 판정은 `useShareLink().share()`의 반환값(기기 공유창으로 보냈을 때만 `true`)에만 의존한다. 플랫폼별 분기(UA 판별 등)를 넣지 않는다
- Android 정확도가 필요해지면 위 카카오 웹훅 대안을 백엔드·기획과 함께 다시 검토한다
- 관련 코드: `src/widgets/funding/FundingGiftVerifyContainer.tsx`, `src/widgets/funding/GiftVerifyShareSheet.tsx`, `src/hooks/useShareLink.ts`
