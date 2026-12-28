---
title: 긴 목록에는 CSS content-visibility를 사용한다
impact: HIGH
impactDescription: 더 빠른 초기 렌더
tags: rendering, css, content-visibility, long-lists
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-content-visibility.md (MIT, © Vercel) -->

## 긴 목록에는 CSS content-visibility를 사용한다

`content-visibility: auto`를 적용해 화면 밖 렌더링을 지연한다.

**CSS:**

```css
.message-item {
  content-visibility: auto;
  contain-intrinsic-size: 0 80px;
}
```

**예시:**

```tsx
function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div className="overflow-y-auto h-screen">
      {messages.map(msg => (
        <div key={msg.id} className="message-item">
          <Avatar user={msg.author} />
          <div>{msg.content}</div>
        </div>
      ))}
    </div>
  )
}
```

메시지가 1000개라면 브라우저는 화면 밖 항목 약 990개의 layout/paint를 건너뛴다(초기 렌더 10× 빠름).
