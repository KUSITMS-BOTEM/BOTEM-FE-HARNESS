---
name: composition-patterns
description: React 컴포지션 패턴(Vercel). boolean prop이 늘어나는 컴포넌트를 리팩터링하거나, 재사용 컴포넌트 API·compound component·context를 설계할 때 사용.
license: MIT
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/SKILL.md (MIT, © Vercel) · 보탬 적용 절 추가, 합본 제외 -->

# React 컴포지션 패턴

유연하고 유지보수하기 쉬운 React 컴포넌트를 만드는 컴포지션 패턴이다.
compound component를 사용하고, 상태를 끌어올리고, 내부를 조합해
boolean prop이 늘어나는 것을 피한다. 이 패턴들은 코드베이스가 커져도 사람과
AI 에이전트 모두 작업하기 쉽게 해준다.

## 보탬 적용 (아래 규칙보다 우선)

- 스타일은 Tailwind + `cn()`(`src/utils/cn.ts`). 컴포넌트 배치·코드 규칙은 [code_style.md](../../rules/code_style.md)를 따른다.
- 패턴은 실제로 분기가 늘어난 컴포넌트에만 적용한다. 미리 추상화하지 않는다.

## 적용 시점

다음 경우에 이 지침을 참고한다.

- boolean prop이 많은 컴포넌트를 리팩터링할 때
- 재사용 컴포넌트 라이브러리를 만들 때
- 유연한 컴포넌트 API를 설계할 때
- 컴포넌트 아키텍처를 리뷰할 때
- compound component나 context provider를 다룰 때

## 우선순위별 규칙 분류

| 우선순위 | 분류                    | 영향도 | 접두사          |
| -------- | ----------------------- | ------ | --------------- |
| 1        | 컴포넌트 아키텍처       | HIGH   | `architecture-` |
| 2        | 상태 관리               | MEDIUM | `state-`        |
| 3        | 구현 패턴               | MEDIUM | `patterns-`     |
| 4        | React 19 API            | MEDIUM | `react19-`      |

## 빠른 참조

### 1. 컴포넌트 아키텍처 (HIGH)

- `architecture-avoid-boolean-props` - 동작을 바꾸려고 boolean prop을 추가하지
  않고 컴포지션을 사용한다
- `architecture-compound-components` - 복잡한 컴포넌트는 공유 context로
  구성한다

### 2. 상태 관리 (MEDIUM)

- `state-decouple-implementation` - 상태를 어떻게 관리하는지는 Provider만
  안다
- `state-context-interface` - 의존성 주입을 위해 state, actions, meta를 가진
  범용 인터페이스를 정의한다
- `state-lift-state` - 형제 컴포넌트가 접근할 수 있게 상태를 provider
  컴포넌트로 옮긴다

### 3. 구현 패턴 (MEDIUM)

- `patterns-explicit-variants` - boolean 모드 대신 명시적인 variant 컴포넌트를
  만든다
- `patterns-children-over-render-props` - renderX props 대신 children으로
  조합한다

### 4. React 19 API (MEDIUM)

> **⚠️ React 19+ 전용.** React 18 이하를 사용하면 이 절은 건너뛴다.

- `react19-no-forwardref` - `forwardRef`를 쓰지 않는다. `useContext()` 대신 `use()`를 사용한다

## 사용 방법

자세한 설명과 코드 예시는 개별 규칙 파일을 읽는다.

```
rules/architecture-avoid-boolean-props.md
rules/state-context-interface.md
```

각 규칙 파일에는 다음이 담겨 있다.

- 왜 중요한지에 대한 간단한 설명
- 잘못된 코드 예시와 설명
- 올바른 코드 예시와 설명
- 추가 맥락과 참고 자료
