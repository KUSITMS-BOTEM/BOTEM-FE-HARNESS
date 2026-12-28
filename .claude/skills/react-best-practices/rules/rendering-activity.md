---
title: 표시/숨김에는 Activity 컴포넌트를 사용한다
impact: MEDIUM
impactDescription: 상태/DOM 보존
tags: rendering, activity, visibility, state-preservation
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-activity.md (MIT, © Vercel) -->

## 표시/숨김에는 Activity 컴포넌트를 사용한다

표시 여부가 자주 전환되는 비용 큰 컴포넌트는 React의 `<Activity>`를 사용해 상태/DOM을 보존한다.

**사용법:**

```tsx
import { Activity } from 'react'

function Dropdown({ isOpen }: Props) {
  return (
    <Activity mode={isOpen ? 'visible' : 'hidden'}>
      <ExpensiveMenu />
    </Activity>
  )
}
```

비용 큰 리렌더와 상태 손실을 피한다.
