# DOM을 이미지로 만들 때 글꼴 임베드 확인하기

> 작성일: 2026-12-01
> 브랜치: `refactor/287-complete-page-performance`
> 결론: **`local()`을 뺀 CSS로 기존 방식과 픽셀 비교하고, 글꼴 없는 대조군을 함께 둔다**

## 증상 / 문제

우리 BotemSans의 `@font-face`는 `src: local("Pretendard …"), url(…)` 순서다. 글꼴이 설치된 PC에서는 `url()` 임베드가 빠져도 설치된 글꼴로 그려질 수 있어, 눈으로 본 결과만으로는 누락을 놓칠 수 있다.

## 원인 / 패턴

1. 비교하는 양쪽의 글꼴 CSS에서 `local(...)`을 지운다: `css.replace(/local\([^)]*\),\s*/g, "")`
2. 같은 노드를 기존 방식(`getFontEmbedCSS`)과 새 방식으로 각각 그려 `getImageData`를 비교한다. 움직임이 있는 화면은 `reducedMotion: "reduce"`로 멈춘다.
3. `fontEmbedCSS: "/* none */"` 대조군이 크게 달라야 비교가 유효하다.
4. 드문 글자(`core` 서브셋 밖, 예: "똠", "뷁")와 모든 굵기를 넣어 본다.

## 결론 및 참고

- jsdom은 `@font-face`의 `src`·`unicode-range`를 버린다. 단위 테스트는 가짜 `CSSFontFaceRule`을 쓴다(`src/utils/__tests__/getUsedFontCSS.test.ts`).
- 측정 사례: [share_image_font_embed_delay.md](../troubleShootings/share_image_font_embed_delay.md)
