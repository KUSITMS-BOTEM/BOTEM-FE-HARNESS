---
title: 예상된 하이드레이션 불일치는 경고를 억제한다
impact: LOW-MEDIUM
impactDescription: 알려진 차이에 대한 불필요한 하이드레이션 경고 방지
tags: rendering, hydration, ssr, nextjs
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-hydration-suppress-warning.md (MIT, © Vercel) -->

## 예상된 하이드레이션 불일치는 경고를 억제한다

SSR 프레임워크(예: Next.js)에서는 일부 값이 서버와 클라이언트에서 의도적으로 다르다(랜덤 ID, 날짜, 로케일/타임존 포맷). 이런 *예상된* 불일치는 동적 텍스트를 `suppressHydrationWarning`이 있는 요소로 감싸 불필요한 경고를 막는다. 실제 버그를 숨기는 데 사용하지 않는다. 남용하지 않는다.

**잘못된 예 (알려진 불일치 경고):**

```tsx
function Timestamp() {
  return <span>{new Date().toLocaleString()}</span>
}
```

**올바른 예 (예상된 불일치만 억제):**

```tsx
function Timestamp() {
  return (
    <span suppressHydrationWarning>
      {new Date().toLocaleString()}
    </span>
  )
}
```
