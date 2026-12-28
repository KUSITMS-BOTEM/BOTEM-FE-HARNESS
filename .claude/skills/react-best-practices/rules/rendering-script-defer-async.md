---
title: script 태그에 defer 또는 async를 사용한다
impact: HIGH
impactDescription: 렌더 블로킹 제거
tags: rendering, script, defer, async, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-script-defer-async.md (MIT, © Vercel) -->

## script 태그에 defer 또는 async를 사용한다

**Impact: HIGH (렌더 블로킹 제거)**

`defer`나 `async`가 없는 script 태그는 스크립트를 다운로드하고 실행하는 동안 HTML 파싱을 차단한다. 이는 First Contentful Paint와 Time to Interactive를 지연시킨다.

- **`defer`**: 병렬로 다운로드하고, HTML 파싱이 끝난 뒤 실행하며, 실행 순서를 유지한다
- **`async`**: 병렬로 다운로드하고, 준비되는 즉시 실행하며, 순서를 보장하지 않는다

DOM이나 다른 스크립트에 의존하는 스크립트에는 `defer`를 사용한다. analytics처럼 독립적인 스크립트에는 `async`를 사용한다.

**잘못된 예 (렌더링을 차단):**

```tsx
export default function Document() {
  return (
    <html>
      <head>
        <script src="https://example.com/analytics.js" />
        <script src="/scripts/utils.js" />
      </head>
      <body>{/* content */}</body>
    </html>
  )
}
```

**올바른 예 (논블로킹):**

```tsx
export default function Document() {
  return (
    <html>
      <head>
        {/* 독립적인 스크립트 - async 사용 */}
        <script src="https://example.com/analytics.js" async />
        {/* DOM에 의존하는 스크립트 - defer 사용 */}
        <script src="/scripts/utils.js" defer />
      </head>
      <body>{/* content */}</body>
    </html>
  )
}
```

**참고:** Next.js에서는 raw script 태그 대신 `strategy` prop을 사용하는 `next/script` 컴포넌트를 우선한다:

```tsx
import Script from 'next/script'

export default function Page() {
  return (
    <>
      <Script src="https://example.com/analytics.js" strategy="afterInteractive" />
      <Script src="/scripts/utils.js" strategy="beforeInteractive" />
    </>
  )
}
```

참고: [MDN - Script element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script#defer)
