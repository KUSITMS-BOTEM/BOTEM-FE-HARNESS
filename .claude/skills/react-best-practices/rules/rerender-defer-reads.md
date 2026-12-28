---
title: 상태 읽기를 사용 시점까지 미루기
impact: MEDIUM
impactDescription: 불필요한 구독을 방지한다
tags: rerender, searchParams, localStorage, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-defer-reads.md (MIT, © Vercel) -->

## 상태 읽기를 사용 시점까지 미루기

동적 상태(searchParams, localStorage)를 콜백 안에서만 읽는다면 구독하지 않는다.

**잘못된 예 (모든 searchParams 변경을 구독한다):**

```tsx
function ShareButton({ chatId }: { chatId: string }) {
  const searchParams = useSearchParams()

  const handleShare = () => {
    const ref = searchParams.get('ref')
    shareChat(chatId, { ref })
  }

  return <button onClick={handleShare}>Share</button>
}
```

**올바른 예 (필요할 때 읽고 구독하지 않는다):**

```tsx
function ShareButton({ chatId }: { chatId: string }) {
  const handleShare = () => {
    const params = new URLSearchParams(window.location.search)
    const ref = params.get('ref')
    shareChat(chatId, { ref })
  }

  return <button onClick={handleShare}>Share</button>
}
```
