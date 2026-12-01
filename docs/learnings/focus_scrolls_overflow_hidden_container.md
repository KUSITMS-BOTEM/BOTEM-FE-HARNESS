# 날짜 휠 열에 Tab으로 포커스하면 휠 전체가 위로 밀려 강조 띠와 어긋난다

> 작성일: 2026-12-01
> 브랜치: `feat/280-a11y-improvement`
> 결론: **포커스된 요소가 `overflow: hidden` 컨테이너보다 길면 브라우저가 컨테이너를 스크롤해 보이게 만든다. 스크롤 자체가 필요 없는 컨테이너는 `overflow: clip`으로 바꾼다**

## 증상 / 문제

- [DateWheelSheet](../../src/components/DateWheelSheet.tsx)의 년·월·일 열을 키보드로 조작할 수 있게 `tabIndex={0}`을 줬다.
- 열을 연 직후에는 정상인데, Tab으로 열에 들어가는 순간 세 열이 모두 약 90px 위로 밀린다. 선택된 값이 가운데 강조 띠가 아니라 맨 위에 붙는다.
- 단위 테스트(jsdom, 목 picker)에서는 재현되지 않고 실제 브라우저(Storybook + Playwright)에서만 보인다.

## 원인 / 패턴

- `react-mobile-picker`의 열(`Picker.Column`)은 모든 항목을 담은 긴 `div`를 `transform`으로 움직여 선택 위치를 맞추고, 바깥 컨테이너는 `overflow: hidden`으로 잘라 보여준다.
- 요소가 포커스를 받으면 브라우저는 그 요소가 보이도록 스크롤 가능한 조상을 스크롤한다. `overflow: hidden`은 사용자 스크롤만 막을 뿐 **프로그램 스크롤(`scrollTop`, focus 시 자동 스크롤)은 허용**한다.
- 그래서 컨테이너의 `scrollTop`이 바뀌고, `transform`으로 맞춘 위치 위에 스크롤 오프셋이 더해져 띠와 어긋났다.

해결: Picker 루트에 `style={{ overflow: "clip" }}`을 준다. `clip`은 스크롤 컨테이너를 만들지 않아 포커스 시 자동 스크롤이 일어나지 않는다. Picker는 사용자 `style`을 기본 스타일 뒤에 합쳐서 덮어쓸 수 있다.

## 배제한 가설

- **키 입력 처리(`ArrowUp`)가 값을 잘못 바꾼다**: `aria-valuetext`는 기대값이었고, 키를 누르기 전에 Tab만 해도 밀렸다.

## 결론 및 참고

- `transform`으로 내용을 움직이는 휠·캐러셀에 포커스를 줄 때는 잘라 보이는 컨테이너가 `overflow: hidden`인지 확인한다. 스크롤이 필요 없으면 `clip`을 쓴다.
- 검증은 jsdom이 아니라 실제 브라우저에서 한다. 레이아웃·스크롤 동작은 jsdom이 계산하지 않는다.
