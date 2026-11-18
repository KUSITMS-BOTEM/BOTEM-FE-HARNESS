# Safari에서 한글 입력 직후 버튼을 누르면 첫 클릭이 무시됨

> 작성일: 2026-11-18
> 브랜치: `feat/165-error-page-and-gift-request-flow`
> 결론: **데스크탑 Safari는 한글 조합 중 첫 마우스 누름을 IME 확정에 써서 페이지에 mousedown/click을 넘기지 않는다. 코드로 막을 문제가 아니며, 원인 분석에서 검증 로직·disabled 조건은 무관했다.**

## 증상 / 문제

`/wish/request`에서 상품 링크 입력란에 한글(`ㅇ`)을 치고 포커스를 유지한 채 "요청 보내기"를 누르면 아무 변화가 없고, 두 번째 클릭에서야 에러 상태와 "잘못된 형식의 링크예요"가 뜬다. 데스크탑 Safari에서만 확인됐다.

## 원인 / 패턴

임시 `console.log`로 이벤트 순서를 찍어 확인했다. 첫 클릭 때 로그는 `onChange("")` → `onChange("ㅇ")` → `compositionend` → `mouseup`뿐이었고, 버튼의 `pointerdown`·`mousedown`·`click`과 `handleSubmit`은 한 번도 호출되지 않았다.

- 한글을 조합하는 동안 Safari는 입력값을 React에 넘기지 않는다(첫 `onChange`는 빈 문자열). 조합 중 글자는 클릭 순간에야 확정되어 상태에 들어온다.
- 조합 중에 마우스를 누르면 그 첫 누름을 IME가 조합 확정에 쓰는 것으로 보인다. 그래서 `mousedown`이 페이지에 오지 않고 `mouseup`만 도착해 `click`이 성립하지 않는다. (Safari 내부 동작은 문서로 확인하지 못한 추정이다.)

## 배제한 가설

- **URL 검증 로직(`isCoupangProductUrl`)**: 두 번째 클릭에서 같은 함수가 정상 동작하고, 첫 클릭에서는 `handleSubmit`까지 도달하지 못해 실행되지도 않았다.
- **입력이 비면 버튼 `disabled`**: 조합 중 값이 `""`이라 버튼이 `pointer-events-none`이어서 `mousedown`을 못 받는다는 가설. 조건을 빼고 확인했지만 증상이 그대로였다.
- **`onChange`가 늦게 와서 방금 켠 에러를 지움**: 에러를 이벤트가 아니라 값에서 계산하도록 바꿔도 그대로였다.
- **Playwright(Chromium·WebKit) 재현**: 첫 클릭에서 정상 동작했다. 맥 한글 IME 조합 타이밍은 시뮬레이션으로 재현되지 않는다.

## 결론 및 참고

- 코드 수정 없이 수용했다. 실사용은 카카오톡 링크로 여는 모바일 웹이 중심이라 데스크탑 Safari 한정 이슈의 우선순위가 낮다. 실기기 iOS Safari 재확인은 미실시.
- 필요하면 버튼에 `onMouseUp` 보조 처리를 둘 수 있지만 클릭이 아닌 이벤트를 제출에 연결하는 우회라 넣지 않았다.
- "한글 입력 → 바로 버튼"에서 첫 클릭이 사라진다면 이 증상을 먼저 의심한다. 버튼 `disabled` 조건이 조합 중 상태 지연과 충돌하는지 함께 본다.
- 재현·원인 확인은 임시 로그로 한다: 버튼의 `onPointerDown`·`onMouseDown`·`onMouseUp`·`onClick`과 입력의 `onChange`·`onCompositionEnd`를 찍어 순서를 비교하고, 확인 후 지운다.
