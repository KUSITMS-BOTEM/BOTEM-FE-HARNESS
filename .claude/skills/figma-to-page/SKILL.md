---
description: Figma 페이지 디자인 링크 하나를 받아 페이지 레벨 섹션 조합과 모션을 구현한다. 모션 유무는 Figma MCP로 자동 판별하고, StatusBar 등 디바이스 프레임 장식 레이어는 무시한다. 개별 컴포넌트 구현·토큰 처리는 figma-to-component 규칙을 그대로 따르며, 사용자 승인 뒤에만 구현을 진행한다.
---

# Figma to Page

Figma 페이지 디자인을 분석해 섹션을 조합하고(필요하면 모션까지 적용해) 하나의 페이지로 구현한다. 개별 컴포넌트 단위 구현은 이 스킬의 범위가 아니다 — 매핑표·토큰·아이콘 파이프라인 등은 모두 [figma-to-component](../figma-to-component/SKILL.md)에 위임한다.

## 입력 형식

`/figma-to-page [페이지 경로] [figma 링크] [구현 시 지킬 추가 정보]`

- 페이지 경로 예: `src/app/(afterLogin)/home/page.tsx`. 이미 있으면 교체·확장하고, 없으면 새로 만든다.
- figma 링크는 **페이지 전체를 나타내는 노드 1개만** 받는다. 모션 시작점을 별도 링크로 요구하지 않는다 — 모션 유무와 범위는 1단계에서 이 링크 하나로 자동 판별한다.

## 읽을 문서

- [docs/design.md](../../../docs/design.md)
- [.claude/rules/code_style.md](../../rules/code_style.md)

색상·간격·radius·아이콘 등 컴포넌트 단위 규칙(tokens.css 기준, Tailwind 스케일 정확히 일치/arbitrary 구분, 아이콘 파이프라인)은 [figma-to-component](../figma-to-component/SKILL.md)의 「읽을 문서」·「금지」를 그대로 따른다. 이 스킬에서 다시 설명하지 않는다.

## 절차

### 1단계 디자인 분석 및 모션 판별

- `figma-design-to-code` 스킬을 먼저 로드하고 `get_design_context`로 입력받은 노드 데이터를 가져온다.
- `get_metadata`로 레이어 트리를 확인해 디바이스 프레임 장식 레이어(예: Status Bar, Home Indicator, Dynamic Island, 브라우저 주소창/하단 메뉴바 등 이름의 레이어, 혹은 실제 콘텐츠 프레임을 감싸는 목업 외곽 레이어)를 식별한다. 이런 레이어는 디자인팀이 모바일 화면에 실제로 어떻게 보이는지 보여주려고 얹어둔 장식일 뿐 구현 대상이 아니므로 **완전히 무시**하고, 그 안쪽 실제 콘텐츠 프레임만 구현 대상 노드로 다시 잡는다. (프로젝트에 `StatusBar`/`SafeArea`/`BottomBar` 같은 컴포넌트가 없다 — 이 레이어를 컴포넌트로 만들지 않는다.)
- `get_design_context` 응답에 모션 힌트(prototype reaction, smart animate 등)가 있는지 확인한다. 불충분하면 `get_motion_context`를 호출해 재확인한다.
  - 모션 없음 → 정적 페이지로 구현한다(이후 단계는 거의 figma-to-component의 1~4단계를 페이지 조합 레벨로 확장한 흐름과 같다).
  - 모션 있음 → `figma-implement-motion` 스킬을 로드하고, 어느 섹션·트리거(on click, after delay 등)에 모션이 걸려 있는지 정리해둔다(4단계에서 사용).

### 2단계 섹션 분해 및 기존 컴포넌트/위젯 매칭

- 콘텐츠 프레임을 섹션 단위(헤더, 리스트, CTA 등)로 분해한다.
- 각 섹션에 대해 `src/components`, `src/widgets`에서 재사용 가능한 컴포넌트를 먼저 찾는다(figma-to-component 2단계와 동일 기준 — 기존 컴포넌트에 props 확장으로 재사용 가능한지 먼저 본다).
- 프로젝트에 없는 컴포넌트나 토큰이 필요하면 임의로 만들지 않고 체크포인트에서 사용자에게 확인한다. 매핑표 작성·토큰 적용·아이콘 파이프라인 등 컴포넌트 단위 구현 규칙은 figma-to-component를 그대로 따른다.

### 3단계 Safe-area / 화면 경계 처리

새 safe-area 로직을 만들지 않고 기존 패턴만 재사용한다.

- 화면 최상단에 붙는 요소: `src/app/layout.tsx`에 이미 `pt-[env(safe-area-inset-top)]`과 `viewportFit: "cover"`가 적용돼 있으므로 페이지에서 추가 처리하지 않는다. 360px 고정 폭 래퍼 안에서 작업한다.
- 화면 하단 고정 CTA가 필요하면 `src/components/BottomCTA.tsx`의 `pb-[calc(var(--padding-large)+env(safe-area-inset-bottom))]` 패턴을 따른다.
- 바텀시트/모달형 레이어가 필요하면 `src/components/BottomSheet.tsx`의 `h-[calc(100dvh_-_env(safe-area-inset-top)_-_32px)]` 계산 패턴을 따른다.

### 4단계 모션 적용 범위 확정 (모션이 있는 경우만)

- `figma-implement-motion` 가이드를 따라 Figma reaction을 프레임·트리거 단위로 정리한다.
- 스타일 우선순위: 기본은 Tailwind + `cn()`. CSS transition/animation으로 표현할 수 없는 경우(시퀀스 오케스트레이션, exit 애니메이션, spring, 제스처 등)에만 framer-motion을 쓴다.
- 새 모션 패턴을 발명하지 않고 이미 쓰이는 레퍼런스를 먼저 따른다: `src/components/BottomSheet.tsx`(`AnimatePresence` + `motion` + `MotionConfig`, 이징 커브를 상수로 분리하는 방식), `src/components/ToastMessage.tsx`.

### 체크포인트 — 사용자 승인

1~4단계 결과 — 페이지 섹션 구성, 재사용할 기존 컴포넌트/신규로 필요한 컴포넌트 목록, (모션이 있다면) 모션 적용 범위 — 를 먼저 채팅 텍스트에 표 형식으로 정리해 보여준다. 신규 컴포넌트·토큰이 필요하면 이 표에 함께 표시한다(figma-to-component 체크포인트와 동일 기준). 그다음 `AskUserQuestion`은 진행 여부만 간단히 묻는다 — 표 내용을 질문 텍스트에 다시 담지 않는다. 승인 전에는 5단계로 넘어가지 않는다.

### 5단계 구현

- 신규/수정이 필요한 개별 컴포넌트는 figma-to-component의 4단계 규칙(loading/empty/error 분리, zod 폼 검증, SVG path 직접 작성 금지, inline style 금지, 접근성 primitive, overflow 처리)을 그대로 따른다.
- 페이지 파일(`page.tsx`)은 `widgets/{domain}/{PageName}Container`를 한 줄로 렌더하는 라우팅 진입점이다. 섹션 조합과 (있다면) 모션 오케스트레이션은 Container가 담당하고, 로직이 길어지면 순수 함수를 `utils/{domain}/`으로 분리한다([code_style.md](../../rules/code_style.md) 참고).
- 1단계에서 제외하기로 확정한 디바이스 프레임/상태바 장식 레이어는 구현하지 않는다.

### 6단계 검증 (선택, 모션이 있을 때 권장)

가능하면 브라우저로 페이지를 실제로 열어 모션을 재생한 뒤 스크린샷을 찍어 Figma `get_screenshot` 결과와 비교한다. 모션이 단순하거나 복잡도가 낮으면 생략하고 7단계 보고의 "미실행"에 이유를 적는다 — 모든 페이지에 강제하지 않는다.

### 7단계 결과 보고

보고 전에 `a11y-reviewer` 에이전트(`.claude/agents/a11y-reviewer.md`)를 반드시 호출해 이번 페이지와 새로 만든·고친 컴포넌트를 검토받는다. 페이지 단위라 시트 밖 `h1`·`main`·제목 순서도 확인 대상이다. 처리 방식은 figma-to-component 5단계와 같다. 호출하지 않았다면 호출했다고 쓰지 않는다.

```
생성/수정 파일:
- src/app/.../page.tsx
- src/components/...

사용한 디자인 자원:
- src/components/...
- src/assets/icons/...
- src/styles/tokens.css: --color-...

모션 적용 범위:
- 없음 — 정적 페이지로 구현 (또는)
- {섹션/트리거}: {적용한 기법}

접근성 리뷰(a11y-reviewer):
- 고친 항목: ...
- 확인 필요(manual): ...

검증:
- 실행: ...
- 미실행: ...
```

## 금지

- 디바이스 프레임/상태바/홈 인디케이터 등 장식 레이어를 컴포넌트로 구현하지 않는다.
- 독자적인 safe-area 계산식을 새로 만들지 않는다 — `layout.tsx`/`BottomCTA.tsx`/`BottomSheet.tsx`의 기존 패턴만 재사용한다.
- 색상 하드코딩, 간격·radius 근사, 사용자 승인 없는 라이브러리 설치 등 컴포넌트 단위 구현 금지 규칙은 figma-to-component를 그대로 따른다.
- CSS로 표현 가능한 모션에 framer-motion을 과도하게 쓰지 않는다.
- 체크포인트 승인 전에 5단계(구현)로 넘어가지 않는다.
- "완성된 페이지가 이상하면 추가 링크를 요청" 같은 수동 복구 플로우는 두지 않는다 — 모션 시작점 링크를 별도로 요구하지 않는다.
