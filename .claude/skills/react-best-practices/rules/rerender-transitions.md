---
title: 긴급하지 않은 업데이트에는 Transition 사용하기
impact: MEDIUM
impactDescription: UI 반응성을 유지한다
tags: rerender, transitions, startTransition, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-transitions.md (MIT, © Vercel) -->

## 긴급하지 않은 업데이트에는 Transition 사용하기

UI 반응성을 유지하려면 빈번하고 긴급하지 않은 state 업데이트를 Transition으로 표시한다.

**잘못된 예 (스크롤할 때마다 UI를 차단한다):**

```tsx
function ScrollTracker() {
  const [scrollY, setScrollY] = useState(0)
  useEffect(() => {
    const handler = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])
}
```

**올바른 예 (차단하지 않는 업데이트):**

```tsx
import { startTransition } from 'react'

function ScrollTracker() {
  const [scrollY, setScrollY] = useState(0)
  useEffect(() => {
    const handler = () => {
      startTransition(() => setScrollY(window.scrollY))
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])
}
```
