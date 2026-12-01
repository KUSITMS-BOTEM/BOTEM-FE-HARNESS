---
description: Figma 디자인/스크린샷을 프로젝트 UI 규칙(토큰·아이콘 파이프라인·컴포넌트 배치)에 맞는 React 컴포넌트로 구현. 매핑표를 사용자 승인받은 뒤에만 구현을 진행한다.
---

# Figma to Component

Figma 디자인 또는 스크린샷을 분석해 이 프로젝트의 UI 규칙에 맞는 React 컴포넌트로 구현한다.

## 입력 형식

`/figma-to-component [figma 링크 또는 "스크린샷 기반"] [구현 시 지킬 추가 정보]`

- figma 링크가 있으면 1단계에서 실제 디자인 데이터를 가져온다.
- 링크 없이 스크린샷/설명만 있으면 수동 분석으로 진행한다.

## 읽을 문서

- [docs/design.md](../../../docs/design.md)
- [.claude/rules/code_style.md](../../rules/code_style.md)

**주의**: design.md의 "확정 필요" 섹션은 색상 팔레트·타이포그래피에 대해서는 stale하다 — 두 값 모두 이미 [src/styles/tokens.css](../../../src/styles/tokens.css)에 상세히 구현되어 있으므로 색상·폰트는 반드시 tokens.css를 기준으로 삼는다. 반면 간격·radius·shadow 토큰은 tokens.css에 없으므로, Figma px 값을 **정확히** 반영한다: Tailwind 기본 스케일에 정확히 일치하는 값이 있으면 이름있는 클래스(`rounded-xl`=12px, `p-3`=12px, `gap-2.5`=10px), 없으면 arbitrary(`rounded-[20px]`, `p-[22px]`). 가까운 스케일로 근사 금지. tokens.css에 새 토큰 추가 확정은 팀 결정 사항이라 하지 않는다.

## 절차

### 1단계 디자인 분석

- figma 링크가 주어지면 `figma-design-to-code` 스킬을 먼저 로드하고 `get_design_context`로 실제 노드 데이터를 가져온다. 링크가 없으면 스크린샷/설명을 기반으로 수동 분석한다.
- `get_design_context`가 특정 노드에서 "unexpected error"로 반복 실패하면(variant가 많은 거대 컴포넌트 시트에서 흔함) 재시도하지 말고 `get_metadata`(레이어 구조) + `get_variable_defs`(바인딩된 토큰 값) + `get_screenshot`(시각 확인·필요시 픽셀 역산)로 대체한다. 상세 원인·재현 조건은 [docs/learnings/figma_get_design_context_variant_sheet_failure.md](../../../docs/learnings/figma_get_design_context_variant_sheet_failure.md) 참고.
- 아래 항목을 정리한다.
  - 레이아웃 방식: flex, grid, table, form, modal
  - 반응형 기준: desktop only, mobile 대응, breakpoint
  - 상태: default, hover, disabled, loading, empty, error
  - 데이터 의존성: 정적 UI, API 연결 UI, form submit UI
  - 버튼류는 Figma 노드에 Touch Area(시각 크기보다 넓은 히트 영역) 레이어, hover·pressed 상태의 반투명 오버레이 레이어가 있는지 확인한다. 있으면 무시하지 말고 그 구조대로 반영한다(상세 규칙은 [docs/design.md](../../../docs/design.md)의 「Button 등 상호작용 컴포넌트 구현 규칙」 참고).
- 매핑표를 작성한다.

  | Figma 속성 | 값       | 프로젝트 매핑                                                                                             |
  | ---------- | -------- | --------------------------------------------------------------------------------------------------------- |
  | Color      | `#...`   | `src/styles/tokens.css`의 색상 변수 (`--color-*`)                                                         |
  | Icon       | 아이콘명 | `src/assets/icons/` 매칭 여부                                                                             |
  | Spacing    | `...px`  | 스케일에 정확히 일치하면 이름있는 클래스(`p-3`, `gap-2.5`), 없으면 `p-[22px]` (근사 금지, 새 토큰 금지)   |
  | Radius     | `...px`  | 스케일에 정확히 일치하면 이름있는 클래스(`rounded-xl`), 없으면 `rounded-[20px]` (근사 금지, 새 토큰 금지) |

- 아이콘 파이프라인 확인:
  - 단색 아이콘: `src/assets/icons/`에 두고 `import Icon from '@/assets/icons/X.svg?react'`로 불러온다. svgr이 fill/stroke를 `currentColor`로 치환하므로 부모 `text-*` 색을 상속한다.
  - 다색 아이콘: `src/assets/icons/multicolor/`에 두고 소스에 `currentColor`(변수부)·고정색을 직접 명시한다. 별도 svgr 인스턴스가 이 폴더는 일괄 치환에서 제외한다.
  - 필요한 아이콘이 `src/assets/icons/`에 없으면 새 라이브러리를 임의로 추가하지 않고 사용자에게 SVG 에셋을 요청한다.
- 노드 중 `Placeholder`가 있으면 별도로 분석하지 않고 [docs/design.md](../../../docs/design.md)의 「Placeholder 텍스트 스타일」 절 값을 그대로 적용한다.

### 2단계 기존 패턴 확인

`src/components`, `src/widgets`에서 유사 UI를 먼저 찾는다. 새 컴포넌트를 만들기 전에 기존 컴포넌트에 onClick/variant/className을 확장해 재사용할 수 있는지 본다.

### 3단계 파일 위치 결정

| 성격                        | 위치                                       |
| --------------------------- | ------------------------------------------ |
| 전역 재사용 컴포넌트        | `src/components/{ComponentName}.tsx`       |
| 특정 도메인 재사용 컴포넌트 | `src/widgets/{domain}/{ComponentName}.tsx` |
| 특정 페이지 전용 조합       | 구현 대상 페이지 폴더                      |

### 체크포인트 — 사용자 승인

1~3단계 결과(매핑표 + 파일 위치 계획)를 정리해 `AskUserQuestion`으로 제시하고 진행 승인을 받는다. 토큰이 없어 arbitrary class로 처리할 간격/radius 값이나 누락된 아이콘이 있으면 이 시점에 함께 확인한다. 승인 전에는 4단계로 넘어가지 않는다.

### 4단계 구현

- 데이터 표시 UI는 loading, empty, error 상태를 분리한다.
- form UI는 `zod`로 값 검증을 하고, 상태는 프로젝트에 이미 쓰이는 상태관리 패턴(로컬 상태/기존 훅)을 따른다.
- 복잡한 Figma SVG path를 컴포넌트 안에 직접 작성하지 않는다 — 에셋 또는 기존 아이콘으로 대체.
- inline style을 사용하지 않는다. className이 필요한 경우 prop으로 노출한다.
- 접근성 있는 button, input, label, dialog primitive를 사용한다.
- 텍스트 overflow가 가능한 flex/grid 자식에는 `min-w-0`, `truncate` 필요성을 확인한다.

### 5단계 결과 보고

보고 전에 `a11y-reviewer` 에이전트(`.claude/agents/a11y-reviewer.md`)를 반드시 호출해 이번에 만든·고친 컴포넌트를 검토받는다. `auto` 항목은 고치고 다시 검토받는다. `manual` 항목은 문구나 의도를 사용자에게 확인해야 하므로 보고에 그대로 남긴다. 호출하지 않았다면 호출했다고 쓰지 않는다.

```
생성/수정 파일:
- src/components/...

사용한 디자인 자원:
- src/components/...
- src/assets/icons/...
- src/styles/tokens.css: --color-...

접근성 리뷰(a11y-reviewer):
- 고친 항목: ...
- 확인 필요(manual): ...

검증:
- 실행: ...
- 미실행: ...
```

`pnpm lint`/`pnpm test`는 코드 스타일 훅이 필요 시 자동으로 지시하므로 이 스킬에서 별도로 강제하지 않는다.

## 금지

- 색상은 하드코딩하지 않고 `src/styles/tokens.css` 변수만 쓴다. 간격·radius는 Tailwind 스케일에 정확히 일치하는 이름있는 클래스(`rounded-xl`, `p-3`)를 우선 쓰고, 일치하는 값이 없을 때만 arbitrary(`rounded-[20px]`)로 명시한다 — 가까운 스케일로 근사하지 않는다.
- 사용자 승인 없이 새 아이콘/폼 라이브러리를 설치하지 않는다.
- `docs/design.md`의 "확정 필요" 항목(간격·radius·shadow)을 임의로 `tokens.css`에 새 토큰으로 추가 확정하지 않는다 — 위 규칙대로 정확값을 넣고, 토큰화가 필요하면 보고만 한다.
- 체크포인트 승인 전에 4단계(구현)로 넘어가지 않는다.
