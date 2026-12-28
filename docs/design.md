# Design

UI 스타일 규칙의 단일 출처. **디자인 시스템 확정됨** — 디자인 토큰은 [`src/styles/tokens.css`](../src/styles/tokens.css), 사용 폰트는 Pretendard([`src/app/globals.css`](../src/app/globals.css)에서 import).

새 컴포넌트를 만들 때는 아래를 따른다.

- 스타일링은 Tailwind CSS + [`cn()`](../src/utils/cn.ts) 조합만 사용한다. 별도 CSS 파일·CSS-in-JS를 새로 도입하지 않는다.
- 전역 스타일·디자인 토큰은 `src/styles/`에 둔다.
- 원자 컴포넌트(Button, Input 등)도 하위 폴더 없이 `src/components/`에 둔다.
- **색상·타이포는 `tokens.css`의 토큰만 사용한다.** 필요한 값이 토큰에 없으면 임의로 만들지 말고 사용자에게 먼저 확인한다 (아래 「확정 필요」 항목도 동일).
- **간격·radius**: Figma 값을 그대로 반영한다 — Tailwind 스케일에 정확히 일치하면 이름있는 클래스(`rounded-xl`, `p-3`, `gap-2.5`), 없으면 arbitrary(`rounded-[20px]`). 가까운 스케일로 근사 금지. `tokens.css`에 새 토큰은 추가하지 않는다(그건 팀 결정 사항).

## Placeholder 텍스트 스타일

Figma의 `Placeholder` 컴포넌트(`filled: true/false` × `size: m/s` variant)는 별도 React 컴포넌트로 만들지 않는다. 실제 폼 필드는 항상 `<input>`을 쓰므로 네이티브 `placeholder:` 상태 + 입력값 텍스트색으로 그대로 커버된다. Figma 링크에 `Placeholder` 노드가 있으면 아래 값을 그대로 적용하고, 이 값을 얻기 위해 별도로 `get_design_context`를 호출하지 않는다.

| variant              | 텍스트 색상                           | 텍스트 크기          |
| -------------------- | ------------------------------------- | -------------------- |
| filled=false, size=m | `placeholder:text-foreground-tetiary` | `text-body-2` (16px) |
| filled=true, size=m  | `text-foreground-normal`              | `text-body-2` (16px) |
| filled=false, size=s | `placeholder:text-foreground-tetiary` | `text-body-4` (14px) |
| filled=true, size=s  | `text-foreground-normal`              | `text-body-4` (14px) |

## Button 등 상호작용 컴포넌트 구현 규칙

디자인 측 결정사항. Button류 컴포넌트를 구현할 때 아래 두 가지를 반영한다.

- **Touch Area**: 작은 버튼은 시각적 크기만으로 클릭 영역을 잡으면 탭하기 어렵다. Figma 컴포넌트에 Touch Area(시각 크기보다 넓은 히트 영역) 레이어가 있으면 그대로 반영해, 실제 클릭/탭 가능 영역을 시각적 크기보다 넓힌다. 시각적 크기는 그대로 유지하고 히트 영역만 넓힌다.
- **hover/pressed 표현**: hover·pressed 색상을 variant별 개별 토큰으로 만들지 않는다. 기존 배경색 위에 반투명 색상 레이어를 겹쳐서 hover/pressed를 표현한다(Figma의 반투명 오버레이 레이어 구조와 동일). 토큰 개수가 기하급수적으로 늘어나는 걸 피하기 위한 결정이다.
- **states prop 금지**: Figma 노드가 `states: Default/Hover/Pressed` 같은 variant prop으로 노출돼 있어도, 내부 레이어 구조에 반투명 오버레이(위 항목의 hover/pressed 레이어, 프로젝트에서는 `Satets` 컴포넌트)가 있다면 그 prop을 그대로 구현에 옮기지 않는다. `Satets` + `group`/`group-hover`/`group-active` CSS로 자동 처리한다(`src/components/Button.tsx` 참고). Figma의 states variant는 디자인 문서화를 위한 것이지, 실제 컴포넌트가 상태를 수동 제어해야 한다는 뜻이 아니다.

## 전환·인터랙션

- 사용자 동작에는 즉시 시각 피드백을 준다(pressed 오버레이, 버튼 `isPending` 로딩 표시). 요청 중 화면이 멈춘 것처럼 보이면 안 된다 — 상태별 처리는 [async_states.md](../.claude/rules/async_states.md).
- 화면 전환은 로딩 중 레이아웃이 튀지 않게 스켈레톤으로 자리를 먼저 잡는다. 연타 방지는 [code_style.md](../.claude/rules/code_style.md) TanStack Query 절을 따른다.
- 모션은 Figma에 정의된 것만 구현한다(임의 추가 금지). 예외: 디자인팀이 정해주지 않은 부분 중 [motion.md](../.claude/rules/motion.md)에 적힌 항목. 디자인팀 값이 항상 1순위다. 접근성은 [accessibility.md](../.claude/rules/accessibility.md).

## 확정 필요

팀에서 정해지는 대로 이 문서를 채운다. 정해지기 전까지는 구현에서 임의로 결정하지 않는다.

- Button 등 원자 컴포넌트의 variant · size 체계
- 참고하는 외부 디자인 가이드가 있다면 그 출처와 적용 범위
