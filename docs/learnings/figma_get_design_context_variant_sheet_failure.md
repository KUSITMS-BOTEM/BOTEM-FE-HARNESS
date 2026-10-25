# Figma get_design_context가 대규모 variant 컴포넌트 시트에서 계속 "unexpected error"로 실패함

> 작성일: 2026-10-25
> 브랜치: `ui/15-common-button-component`
> 결론: **get_design_context가 특정 노드에서 막히면 get_metadata + get_variable_defs + get_screenshot 조합으로 대체한다 — 재시도로는 해결 안 됨**

## 증상 / 문제

Figma MCP의 `get_design_context`를 variant가 많은(100개 이상) 컴포넌트 시트 안의 개별 variant 노드에 호출하면 매번 "An unexpected error occurred" (Debug UUID만 다름)로 실패한다. 상위 프레임 노드(전체 시트)는 sparse 메타데이터로 정상 응답하지만, 그 안의 개별 symbol/variant 노드는 전부 실패한다.

재현 조건에 병렬/순차 호출, Figma 데스크톱 앱·플러그인 재시작, MCP 세션 재생성(`create_session` 새로 호출) 모두 영향이 없었다 — 어떤 조합으로도 같은 노드에서 계속 실패했다.

## 원인 / 패턴

Figma MCP 서버 쪽 코드 생성 단계가 거대한 variant 세트에 속한 개별 컴포넌트 노드를 다룰 때 서버 사이드에서 깨지는 것으로 추정된다. 클라이언트(세션·재시도·호출 방식)로는 고칠 수 없는 문제다.

같은 노드에 대해 다른 Figma MCP 도구는 전부 정상 동작했다:

- `get_metadata` — 레이어 구조(자식 노드 id·이름·크기, 예: Touch Area·아이콘 슬롯·텍스트) 정상 반환
- `get_variable_defs` — 바인딩된 디자인 토큰 값(색상 hex, spacing, radius, font) 정상 반환
- `get_screenshot` — PNG 렌더 정상 반환
- `get_motion_context` — 애니메이션 데이터 정상 반환(대상 노드에 실제 모션이 없으면 빈 값)

## 배제한 가설

- 병렬 호출로 인한 충돌 → 순차 호출로도 동일하게 실패해서 배제
- 세션/캐시 문제 → 새 `create_session` + Figma 앱·플러그인 재시작 후에도 동일하게 실패해서 배제
- 애니메이션 데이터 때문에 막힘 → `get_motion_context`로 선행 호출해도 이후 `get_design_context`는 여전히 실패했고, 애초에 해당 노드엔 모션 데이터 자체가 없었음(`motionSummary: null`)

## 결론 및 참고

`get_design_context`가 한 노드에서 "unexpected error"로 반복 실패하면 재시도하지 말고 아래 조합으로 대체한다:

1. `get_metadata`로 레이어 구조(치수, 자식 레이어 이름·위치) 확보
2. `get_variable_defs`로 그 노드에 바인딩된 디자인 토큰 값 확보 (색상 hex, spacing, radius, font 등 — 변수가 바인딩 안 된 값은 안 나옴)
3. `get_screenshot`으로 시각 확인. 변수가 바인딩되지 않은 값(예: hover/pressed 오버레이 투명도, disabled opacity)은 PNG를 다운로드해 픽셀 RGB를 직접 역산해 근사치를 구한다 — PIL 등 외부 패키지 없이 순수 파이썬으로 PNG 디코딩 가능(zlib 압축 해제 + 필터 언필터링)

이 방식으로 얻은 값은 `get_design_context`의 "레퍼런스 코드"보다 오히려 더 정밀하다(실제 바인딩된 토큰 이름을 알 수 있다). 단, 변수가 바인딩되지 않은 시각 속성(투명도 등)은 PNG 역산 근사치이므로 한계가 있다는 점을 구현에 명시해야 한다(예: `ponytail:` 주석).

관련 적용: [figma-to-component 스킬](../../.claude/skills/figma-to-component/SKILL.md) 1단계 디자인 분석 절차.
