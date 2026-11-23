# 선물 선택 API 응답 뒤 쿠팡 새 탭이 막히는 문제

- 분류: 트러블슈팅
- 날짜: 2026-11-23
- 관련: `feat/212-gift-verify-share-sheet`, [openPendingTab.ts](../../src/utils/openPendingTab.ts), [FundingResultContainer.tsx](../../src/widgets/funding/FundingResultContainer.tsx), [FundingGiftChangeWishContainer.tsx](../../src/widgets/funding/FundingGiftChangeWishContainer.tsx)

## 문제 상황

선물 확인 화면(FUND-PG-011/012)과 위시 변경 화면의 쿠팡 구매 버튼에 선물 선택 API(`POST /api/fundings/{fundingId}/gift-choice`)를 연결했다. 이 API는 펀딩을 '선물 인증 대기'로 바꾸고 이동할 `productUrl`을 돌려준다.

응답을 받은 뒤 `window.open`으로 쿠팡을 열면, 클릭 제스처가 끊겨 브라우저가 팝업으로 막을 수 있다. 그러면 서버 상태는 이미 바뀌어 기간 연장·상품 변경을 할 수 없는데, 사용자에게는 쿠팡 이동도 안내도 없다.

## 과정

1. 처음 연결할 때 응답을 기다린 뒤 창을 여는 문제를 인지했다. 클릭 즉시 빈 탭을 열고 응답이 오면 그 탭의 `location`을 바꾸는 방식으로 구현했다. `noopener`를 주면 `window.open`이 `null`을 돌려줘 나중에 탭을 조작할 수 없으므로, 이동 직전에 `opener`를 끊는다.
2. 품질 리뷰에서 빈 탭조차 막히는 경우가 지적됐다. 이때도 API는 그대로 호출돼 서버 상태만 바뀌고 반응이 없다. 카톡 공유 링크로 들어오는 인앱 브라우저 사용자가 많아 무시하기 어렵다.
3. 검토한 대안:
   - **새 탭이 막히면 API를 부르지 않고 안내만 띄우기**: 새 탭을 아예 못 여는 인앱 브라우저에서는 영영 구매할 수 없어 버렸다.
   - **API 성공 후 "쿠팡으로 이동" Dialog를 띄워 한 번 더 누르게 하기**: 두 번째 클릭은 제스처라 열리지만, Dialog UI가 새로 필요하고 단계가 늘어 버렸다.
   - **그대로 두기**: API는 같은 결과를 다시 돌려주지만, 새 탭이 계속 막히는 환경에서는 계속 반응이 없어 버렸다.
   - **새 탭이 막히면 지금 탭에서 이동하기**: 보탬 화면은 벗어나지만 쿠팡에는 확실히 가고 서버 상태와도 맞아 채택했다.

## 해결

두 화면이 같은 처리를 쓰도록 [openPendingTab.ts](../../src/utils/openPendingTab.ts)로 분리했다.

- 클릭 핸들러 첫 줄에서 `window.open("", "_blank")`로 빈 탭을 연다.
- 성공하면 `productUrl`을 `isValidUrl`로 검사한 뒤 `tab.opener = null`, `tab.location.href = url`로 보낸다. 링크가 잘못됐으면 탭을 닫는다.
- 탭이 `null`(새 탭 차단)이면 `window.location.assign(url)`로 지금 탭에서 이동한다.
- 요청이 실패하면 빈 탭을 닫고, 에러 안내는 전역 `MutationCache` Dialog에 맡긴다.
- 요청 중에는 `useChooseGiftMutation`의 `isPending`으로 버튼을 로딩·비활성화해 중복 요청을 막는다.

## 개선 결과

| 지표                                             | 개선 전                     | 개선 후          | 측정 도구                       |
| ------------------------------------------------ | --------------------------- | ---------------- | ------------------------------- |
| iOS Safari에서 구매 버튼 → 쿠팡 진입             | 미측정                      | 미측정           | 실기기 수동 확인                |
| 카카오톡 인앱 브라우저에서 구매 버튼 → 쿠팡 진입 | 미측정                      | 미측정           | 실기기 수동 확인                |
| 새 탭 차단 시 동작 (단위 테스트)                 | 이동 없음 (`navigate` 종료) | 지금 탭에서 이동 | Vitest `openPendingTab.test.ts` |

실기기에서 재현·검증하지 않았다. 측정 방법: 배포 환경에서 iOS Safari와 카카오톡 인앱 브라우저로 결과를 연 펀딩의 선물 확인 화면에 들어가 구매 버튼을 누르고, 쿠팡에 들어가는지와 홈에 '인증할 선물' 배너가 생기는지 각 3회 확인한다.

## 남은 한계

- 새 탭이 막힌 환경에서는 보탬 화면을 벗어나므로, 사용자가 뒤로 가기로 돌아와야 한다.
- 지금 탭 이동이 인앱 브라우저에서 쿠팡 앱 열기로 이어지는지는 확인하지 않았다.
