---
title: 명시적인 조건부 렌더링을 사용한다
impact: LOW
impactDescription: 0이나 NaN 렌더링 방지
tags: rendering, conditional, jsx, falsy-values
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-conditional-render.md (MIT, © Vercel) -->

## 명시적인 조건부 렌더링을 사용한다

조건이 `0`, `NaN` 또는 화면에 렌더링되는 다른 falsy 값이 될 수 있으면, 조건부 렌더링에 `&&` 대신 명시적인 삼항 연산자(`? :`)를 사용한다.

**잘못된 예 (count가 0이면 "0"이 렌더링됨):**

```tsx
function Badge({ count }: { count: number }) {
  return (
    <div>
      {count && <span className="badge">{count}</span>}
    </div>
  )
}

// count = 0이면 렌더링 결과: <div>0</div>
// count = 5이면 렌더링 결과: <div><span class="badge">5</span></div>
```

**올바른 예 (count가 0이면 아무것도 렌더링하지 않음):**

```tsx
function Badge({ count }: { count: number }) {
  return (
    <div>
      {count > 0 ? <span className="badge">{count}</span> : null}
    </div>
  )
}

// count = 0이면 렌더링 결과: <div></div>
// count = 5이면 렌더링 결과: <div><span class="badge">5</span></div>
```
