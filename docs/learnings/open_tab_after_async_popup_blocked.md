# 비동기 응답 뒤에 새 탭을 열면 팝업 차단에 걸린다

> 작성일: 2026-11-23
> 브랜치: `feat/212-gift-verify-share-sheet`
> 결론: **클릭 즉시 빈 탭을 열어 두고 응답이 오면 그 탭을 보낸다. 새 탭 자체가 막히면 지금 탭에서 이동한다** — [openPendingTab.ts](../../src/utils/openPendingTab.ts)

## 증상 / 문제

선물 확인 화면의 "쿠팡에서 선물 사러 가기"·"차액으로 구매"는 선물 선택 API(`POST /api/fundings/{fundingId}/gift-choice`)를 호출한 뒤, 응답의 `productUrl`로 쿠팡을 새 탭에 열어야 한다.
`await` 뒤에 `window.open(productUrl, "_blank")`를 부르면 브라우저가 팝업으로 보고 막을 수 있다. 이때 서버는 이미 '선물 인증 대기'로 바뀌어 연장·상품 변경이 막히지만, 화면에는 아무 반응이 없다.

실기기에서 재현해 보지는 않았다. 아래는 알려진 브라우저 동작을 근거로 미리 막은 것이다.

## 원인 / 패턴

- 브라우저는 사용자 클릭 핸들러 안에서 동기로 호출한 `window.open`만 허용한다. 네트워크 응답을 기다린 뒤에는 클릭 제스처가 끊겨 팝업으로 취급되며, 특히 iOS Safari가 엄격하다.
- `"noopener"`를 주면 `window.open`이 `null`을 돌려줘 나중에 탭을 조작할 수 없다. 그래서 빈 탭은 옵션 없이 열고, 이동 직전에 `tab.opener = null`로 원래 창 참조를 끊는다.
- 카카오톡 인앱 브라우저처럼 새 탭 열기를 아예 막는 환경에서는 클릭 직후에 연 빈 탭조차 `null`이다. 보탬은 카톡 공유 링크로 들어오는 사용자가 많아 이 경우를 따로 처리해야 한다.

## 결론 및 참고

`openPendingTab()`을 클릭 핸들러 첫 줄에서 부르고, mutation 콜백에서 `navigate`/`close`를 부른다.

```ts
const tab = openPendingTab();
chooseGiftMutation.mutate(undefined, {
  onSuccess: data => tab.navigate(data?.productUrl),
  onError: tab.close,
});
```

- `navigate(url)`: `isValidUrl`을 통과하면 열어 둔 탭을 보낸다. 링크가 잘못됐으면 탭을 닫는다. 탭이 없으면(새 탭 차단) `window.location.assign`으로 지금 탭에서 이동한다.
- `close()`: 요청이 실패하면 빈 탭을 닫는다. 에러 안내는 전역 `MutationCache` Dialog가 띄운다.
- 사용처: [FundingResultContainer.tsx](../../src/widgets/funding/FundingResultContainer.tsx), [FundingGiftChangeWishContainer.tsx](../../src/widgets/funding/FundingGiftChangeWishContainer.tsx). 테스트는 [openPendingTab.test.ts](../../src/utils/__tests__/openPendingTab.test.ts)에 있다.
- 요청 없이 바로 여는 링크(위시 상세의 판매처 등)는 기존대로 `window.open(url, "_blank", "noopener,noreferrer")`를 쓴다.
