# Playwright WebKit(Windows)에서 `document.fonts.ready`가 끝나지 않음

> 작성일: 2026-12-01
> 브랜치: `refactor/287-complete-page-performance`
> 결론: **`document.fonts.ready`를 끝없이 기다리지 않는다**

## 증상 / 문제

Chromium에서는 바로 끝나는 `page.evaluate`가 WebKit에서는 돌아오지 않았다. 안에서 `await document.fonts.ready`를 하고 있었다.

## 원인 / 패턴

- Windows의 Playwright WebKit에서 `document.fonts.status`가 `loading`에 머물렀고, 3초를 기다려도 `ready`가 끝나지 않았다. 일부 `FontFace`의 상태는 `error`였다.
- 근본 원인은 확인하지 않았다. 실제 Safari·iOS에서 재현되는지도 미확인이다.

## 결론 및 참고

- 앱 코드에서 이미지 생성 같은 동작을 `document.fonts.ready`에 걸지 않는다. `src/utils/getUsedFontCSS.ts`는 CSS의 `@font-face` 규칙을 직접 읽는다.
- 측정 스크립트에서는 `Promise.race`로 시간 제한을 둔다. Playwright 라이브러리 모드의 `page.evaluate`는 알아서 끝나지 않았다.
