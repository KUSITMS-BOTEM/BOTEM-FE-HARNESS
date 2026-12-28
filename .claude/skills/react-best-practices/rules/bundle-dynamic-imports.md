---
title: 무거운 컴포넌트는 동적 import한다
impact: CRITICAL
impactDescription: TTI와 LCP에 직접 영향
tags: bundle, dynamic-import, code-splitting, next-dynamic
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-dynamic-imports.md (MIT, © Vercel) -->

## 무거운 컴포넌트는 동적 import한다

초기 렌더에 필요 없는 큰 컴포넌트는 `next/dynamic`으로 지연 로드한다.

**잘못된 예 (Monaco가 메인 청크에 번들된다, 약 300KB):**

```tsx
import { MonacoEditor } from './monaco-editor'

function CodePanel({ code }: { code: string }) {
  return <MonacoEditor value={code} />
}
```

**올바른 예 (Monaco를 필요할 때 로드한다):**

```tsx
import dynamic from 'next/dynamic'

const MonacoEditor = dynamic(
  () => import('./monaco-editor').then(m => m.MonacoEditor),
  { ssr: false }
)

function CodePanel({ code }: { code: string }) {
  return <MonacoEditor value={code} />
}
```
