---
title: 중요하지 않은 서드파티 라이브러리는 지연 로드한다
impact: MEDIUM
impactDescription: hydration 이후 로드
tags: bundle, third-party, analytics, defer
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-defer-third-party.md (MIT, © Vercel) -->

## 중요하지 않은 서드파티 라이브러리는 지연 로드한다

분석, 로깅, 오류 추적은 사용자 상호작용을 막을 이유가 없다. hydration 이후에 로드한다.

**잘못된 예 (초기 번들을 차단한다):**

```tsx
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
```

**올바른 예 (hydration 이후 로드한다):**

```tsx
import dynamic from 'next/dynamic'

const Analytics = dynamic(
  () => import('@vercel/analytics/react').then(m => m.Analytics),
  { ssr: false }
)

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
```
