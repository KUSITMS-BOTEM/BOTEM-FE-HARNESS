---
description: 접근성 규칙 (평가 항목 — 시맨틱 마크업·키보드 내비게이션·대체 텍스트)
paths:
  - "src/components/**/*.tsx"
  - "src/widgets/**/*.tsx"
  - "src/app/**/*.tsx"
---

# Accessibility

큐시즘 평가 「UI/UX 30%」에 접근성이 명시돼 있다. 새 UI를 만들 때 아래를 기본으로 지킨다.

## 시맨틱 마크업

- 클릭 가능한 요소는 `<button>`(동작) / `<a>`·`next/link`(이동)로 만든다. `div`·`span`에 `onClick`만 달지 않는다.
- 페이지당 `<h1>` 하나, 제목 레벨을 건너뛰지 않는다. 영역은 `main`/`nav`/`header`/`section` 등 의미 있는 태그로 나눈다.
  - 페이지를 이동하면 [RouteAnnouncer](../../src/lib/RouteAnnouncer.tsx)가 새 페이지의 `h1`(시트 밖)을 스크린리더에 읽어 준다. `h1`이 없으면 이동이 안내되지 않는다. 공통 `Header`에 `title`을 주면 `h1`이 되고, 화면에 제목 글자가 없으면 `sr-only` `h1`을 둔다. 근거: [learnings/route_change_not_announced_same_title.md](../../docs/learnings/route_change_not_announced_same_title.md)
- 목록은 `ul/ol > li`. 장식용 구분선·배경은 `aria-hidden`.

## 대체 텍스트·레이블

- 텍스트 없는 버튼(아이콘 버튼)은 `aria-label` 필수. 기존 `IconButton`은 `aria-label`이 필수 prop이므로 새로 만들지 말고 재사용한다.
- 의미 있는 이미지는 내용을 설명하는 `alt`, 장식 이미지는 `alt=""`. `alt` 누락 금지.
- 폼 필드는 `label`과 연결하고(`htmlFor`/`id` 또는 감싸기), 에러·도움말 문구는 `aria-describedby`로 연결한다. placeholder를 label 대용으로 쓰지 않는다.

## 키보드 내비게이션

- 모든 상호작용 요소를 Tab으로 도달·Enter/Space로 조작할 수 있어야 한다. `tabIndex`는 `0`/`-1`만 쓴다(양수 금지).
- 포커스 표시를 지우지 않는다(`outline-none` 단독 사용 금지 — 대체 `focus-visible:` 스타일을 함께 준다).
- Dialog·BottomSheet 같은 오버레이는 열릴 때 포커스를 안으로 옮기고, Esc로 닫히며, 닫힌 뒤 트리거로 포커스를 돌려준다. 기존 `Dialog`·`BottomSheet`(`<dialog>` 기반)를 재사용하고 새로 만들지 않는다. 시트 위에 뜨는 팝오버의 Esc는 팝오버만 닫고 바깥 시트는 남긴다.
  - 이 동선은 [e2e/keyboard/overlay-focus.spec.ts](../../e2e/keyboard/overlay-focus.spec.ts)가 검증한다. 새 오버레이(시트·확인 창·팝오버·펼침 메뉴)를 만들면 이 스펙의 `CASES`에 한 줄 추가한다.
- 커스텀 위젯(Combobox·휠 선택 등)은 마우스·터치 경로만 만들지 말고 키보드 경로도 같이 구현한다.

## 검증

- 작업 후 Tab만으로 핵심 동작이 끝까지 되는지 한 번 확인한다.
- 자동 검사가 PR마다 돈다: `pnpm lint`(jsx-a11y recommended), Storybook 스토리별 axe(CI `storybook-a11y` 잡), E2E 화면별 `expectNoA11yViolations`(`e2e/a11y.ts`)와 키보드 동선 스펙. `dev`의 필수 체크는 `unit-test`뿐이라 이 잡들이 실패해도 머지가 막히지는 않으니, 실패하면 머지 전에 고친다. 규칙을 끌 때는 줄·스토리 단위로 끄고 이유를 적는다.
- 색 대비는 토큰 문제라 디자인 결정으로 넘겼다([decisions/a11y_color_contrast_excluded.md](../../docs/decisions/a11y_color_contrast_excluded.md)). Storybook에서는 끄고, E2E에서는 알려진 토큰 조합(`KNOWN_LOW_CONTRAST`)만 허용한다. 목록 밖 조합이 나오면 새 대비 문제이니 목록에 넣지 말고 색을 고친다.
- `figma-to-component`·`figma-to-page`는 결과 보고 전에 `a11y-reviewer` 에이전트로 검토받는다. 그 밖의 UI 변경도 "접근성 리뷰해줘"로 같은 에이전트를 쓸 수 있다.
- Lighthouse 접근성 점수는 `lighthouserc.json`에서 0.9 이상을 기준으로 둔다. 점수가 내려가면 원인 항목을 고친다.
- 접근성 범위를 의도적으로 제외해야 하면 임의로 넘기지 말고 사용자에게 확인하고 [decisions/](../../docs/decisions/README.md)에 기록한다.
