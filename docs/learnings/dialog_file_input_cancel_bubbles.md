# <dialog> 안의 파일 선택을 취소하면 시트가 닫힌다

> 작성일: 2026-11-17
> 브랜치: `feat/151-letter-sticker`
> 결론: **`<dialog>`의 cancel 핸들러는 `event.target === dialog`일 때만 처리한다**

## 증상 / 문제

OpenSheet 안의 `<input type="file">`로 사진 선택창을 띄운 뒤 파일을 고르지 않고 취소하면 시트 전체가 닫혔다.

## 원인 / 패턴

최신 브라우저는 파일 선택 취소 시 input에 `cancel` 이벤트를 발생시키고, 이 이벤트는 버블링된다.
`<dialog>`의 Esc 닫기도 같은 이름의 `cancel` 이벤트라, OpenSheet의 `dialog.addEventListener("cancel", ...)`가
input에서 올라온 cancel까지 받아 `onClose()`를 호출했다.

## 결론 및 참고

`OpenSheet`의 handleCancel 첫 줄에서 `if (event.target !== dialog) return;`으로 dialog 자신의 cancel(Esc)만 처리한다.
OpenSheet 안의 모든 파일 입력에 적용되며 `OpenSheet.test.tsx`에 회귀 테스트가 있다.
