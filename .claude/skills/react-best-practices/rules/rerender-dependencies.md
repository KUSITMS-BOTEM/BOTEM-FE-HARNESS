---
title: Effect 의존성 좁히기
impact: LOW
impactDescription: Effect 재실행을 최소화한다
tags: rerender, useEffect, dependencies, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-dependencies.md (MIT, © Vercel) -->

## Effect 의존성 좁히기

Effect 재실행을 최소화하려면 객체 대신 원시값을 의존성으로 지정한다.

**잘못된 예 (user의 어떤 필드가 바뀌어도 재실행한다):**

```tsx
useEffect(() => {
  console.log(user.id)
}, [user])
```

**올바른 예 (id가 바뀔 때만 재실행한다):**

```tsx
useEffect(() => {
  console.log(user.id)
}, [user.id])
```

**파생 상태는 Effect 밖에서 계산한다:**

```tsx
// 잘못된 예: width=767, 766, 765...마다 실행된다
useEffect(() => {
  if (width < 768) {
    enableMobileMode()
  }
}, [width])

// 올바른 예: boolean이 전환될 때만 실행된다
const isMobile = width < 768
useEffect(() => {
  if (isMobile) {
    enableMobileMode()
  }
}, [isMobile])
```
