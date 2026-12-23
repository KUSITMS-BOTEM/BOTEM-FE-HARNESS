---
description: 모바일 환경(iOS Safari 등) 고려 규칙 — 터치 인터랙션·뷰포트 관련 UI 작성 시
paths:
  - "src/components/**/*.tsx"
  - "src/widgets/**/*.tsx"
---

# Mobile First

보탬은 카카오톡 공유 링크로 열리는 서비스라 실사용자의 대다수가 모바일 웹이다. 데스크탑 브라우저에서만 확인하고 끝내지 말 것.

## 터치 제스처

- 커스텀 드래그·스와이프(가로 스크롤 등)를 구현할 때는 CSS `touch-action`을 반드시 명시한다 (`touch-pan-x`/`touch-pan-y`/`touch-none`). 지정하지 않으면 iOS Safari가 브라우저 기본 제스처(스크롤·줌)와 충돌해 의도한 축 밖으로도 움직인다.
  - 근거: [ChipGroup 가로 스크롤이 세로로도 드래그되던 문제](../../../src/components/ChipGroup.tsx) (이슈 #87)
- `onPointerDown` 등에서 `event.pointerType`으로 mouse/touch를 분기했다면, 마우스 경로만 만들고 터치는 브라우저 기본 동작에 맡기는 식이 아닌지 — 터치 경로도 실제로 의도대로 동작하는지 같이 검토한다.

## hover 전용 UI 금지

- `:hover`로만 노출되는 요소는 터치 기기에 없거나(hover 없음) 탭 후 계속 활성 상태로 남을 수 있다. 터치 전용 분기가 필요하면 `pointer-coarse:` Tailwind variant를 쓴다.
  - 근거: [펀딩 CTA 키보드 숨김 처리](../../docs/troubleShootings/funding_cta_keyboard_hide.md)에서 이미 쓰인 패턴

## 뷰포트·안전 영역

- 전체 화면 높이는 `h-screen`(`100vh`) 대신 `h-dvh`를 쓴다. iOS Safari는 주소창 유무로 `100vh`가 실제 보이는 영역보다 커서 하단이 가려진다.
- `fixed bottom-0` 요소는 `pb-[env(safe-area-inset-bottom)]`로 홈 인디케이터 영역을 피한다.
- 화면 높이를 채우는 래퍼는 `min-h`가 아니라 `h-[calc(100svh…)]`로 높이를 고정하고, 고정 크기 자식(`shrink-0`)은 줄어들게 한다. `min-h` 래퍼는 자식 합만큼 커져 하단 CTA가 뷰포트 밖으로 밀리고 iOS 하단 툴바와 겹친다(보정 패딩으로 풀지 말 것). 근거: [learnings/bottom_cta_overlaps_mobile_toolbar.md](../../docs/learnings/bottom_cta_overlaps_mobile_toolbar.md)

## 화면 크기 대응

- 화면 폭별 반응형 레이아웃(`md:`/`lg:` breakpoint)은 만들지 않는다. 앱은 `max-w-app`(440px) 한 열을 가운데 정렬해 태블릿·데스크탑에서도 같은 화면을 보여준다. 근거: [decisions/mobile_web_only_layout.md](../../docs/decisions/mobile_web_only_layout.md)
- 화면 전체 폭에 붙는 `fixed` 요소는 `mx-auto w-full max-w-app`으로 앱 컬럼에 맞춘다. 고정 px 너비로 가로 스크롤이 생기지 않게 한다.
- 확인 뷰포트: 360px(소형 모바일) · 390px. 넓은 화면에서는 컬럼이 가운데에 놓이고 가로 스크롤이 없는지만 본다.

## 검증

- 작업 완료 전 최소 Chrome DevTools 모바일 에뮬레이션(터치 시뮬레이션 체크)으로 확인한다. 가능하면 실기기(iOS Safari)까지 — 데스크탑 확인만으로 완료 보고하지 않는다.
