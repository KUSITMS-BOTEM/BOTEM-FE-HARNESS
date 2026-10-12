# Design

UI 스타일 규칙의 단일 출처. **아직 확정된 디자인 시스템이 없다.**

지금 상태에서 새 컴포넌트를 만들 때는 아래를 따른다.

- 스타일링은 Tailwind CSS + [`cn()`](../src/utils/cn.ts) 조합만 사용한다. 별도 CSS 파일·CSS-in-JS를 새로 도입하지 않는다.
- 전역 스타일·디자인 토큰은 `src/styles/`에 둔다 (plan_spec §9).
- 원자 컴포넌트(Button, Input 등)도 하위 폴더 없이 `src/components/`에 둔다.
- **색상·타이포 값을 임의로 정하지 말 것.** 아래 「확정 필요」 항목에 걸리는 값이 필요하면 사용자에게 먼저 확인한다.
- **간격·radius**: Figma 값을 그대로 반영한다 — Tailwind 스케일에 정확히 일치하면 이름있는 클래스(`rounded-xl`, `p-3`, `gap-2.5`), 없으면 arbitrary(`rounded-[20px]`). 가까운 스케일로 근사 금지. `tokens.css`에 새 토큰은 추가하지 않는다(그건 팀 결정 사항).
- 시드풀 블록의 시각 속성(크기·색·배치)은 디자인이 아니라 **도메인 규칙**이다 — [plan_spec.md](plan_spec.md) §7.1·§7.2를 따른다.

## Placeholder 텍스트 스타일

Figma의 `Placeholder` 컴포넌트(`filled: true/false` × `size: m/s` variant)는 별도 React 컴포넌트로 만들지 않는다. 실제 폼 필드는 항상 `<input>`을 쓰므로 네이티브 `placeholder:` 상태 + 입력값 텍스트색으로 그대로 커버된다. Figma 링크에 `Placeholder` 노드가 있으면 아래 값을 그대로 적용하고, 이 값을 얻기 위해 별도로 `get_design_context`를 호출하지 않는다.

| variant              | 텍스트 색상                           | 텍스트 크기          |
| -------------------- | ------------------------------------- | -------------------- |
| filled=false, size=m | `placeholder:text-foreground-tetiary` | `text-body-2` (16px) |
| filled=true, size=m  | `text-foreground-normal`              | `text-body-2` (16px) |
| filled=false, size=s | `placeholder:text-foreground-tetiary` | `text-body-4` (14px) |
| filled=true, size=s  | `text-foreground-normal`              | `text-body-4` (14px) |

## 확정 필요

팀에서 정해지는 대로 이 문서를 채운다. 정해지기 전까지는 구현에서 임의로 결정하지 않는다.

- 색상 팔레트 (primary / secondary / semantic)
- 타이포그래피 스케일, 사용 폰트 (`src/assets/fonts/`)
- Button 등 원자 컴포넌트의 variant · size 체계
- shadow 토큰
- 참고하는 외부 디자인 가이드가 있다면 그 출처와 적용 범위
