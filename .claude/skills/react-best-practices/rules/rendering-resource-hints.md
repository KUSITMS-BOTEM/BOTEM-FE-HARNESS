---
title: React DOM 리소스 힌트를 사용한다
impact: HIGH
impactDescription: 핵심 리소스 로드 시간 단축
tags: rendering, preload, preconnect, prefetch, resource-hints
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-resource-hints.md (MIT, © Vercel) -->

## React DOM 리소스 힌트를 사용한다

**Impact: HIGH (핵심 리소스 로드 시간 단축)**

React DOM은 브라우저에 앞으로 필요할 리소스를 알려주는 API를 제공한다. 특히 서버 컴포넌트에서 클라이언트가 HTML을 받기도 전에 리소스 로드를 시작할 때 유용하다.

- **`prefetchDNS(href)`**: 연결할 것으로 예상되는 도메인의 DNS를 조회한다
- **`preconnect(href)`**: 서버와 연결(DNS + TCP + TLS)을 맺는다
- **`preload(href, options)`**: 곧 사용할 리소스(스타일시트, 폰트, 스크립트, 이미지)를 가져온다
- **`preloadModule(href)`**: 곧 사용할 ES 모듈을 가져온다
- **`preinit(href, options)`**: 스타일시트나 스크립트를 가져와 평가한다
- **`preinitModule(href)`**: ES 모듈을 가져와 평가한다

**예시 (서드파티 API에 preconnect):**

```tsx
import { preconnect, prefetchDNS } from 'react-dom'

export default function App() {
  prefetchDNS('https://analytics.example.com')
  preconnect('https://api.example.com')

  return <main>{/* content */}</main>
}
```

**예시 (핵심 폰트와 스타일 preload):**

```tsx
import { preload, preinit } from 'react-dom'

export default function RootLayout({ children }) {
  // 폰트 파일 preload
  preload('/fonts/inter.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })

  // 핵심 스타일시트를 가져와 즉시 적용
  preinit('/styles/critical.css', { as: 'style' })

  return (
    <html>
      <body>{children}</body>
    </html>
  )
}
```

**예시 (코드 분할된 라우트의 모듈 preload):**

```tsx
import { preloadModule, preinitModule } from 'react-dom'

function Navigation() {
  const preloadDashboard = () => {
    preloadModule('/dashboard.js', { as: 'script' })
  }

  return (
    <nav>
      <a href="/dashboard" onMouseEnter={preloadDashboard}>
        Dashboard
      </a>
    </nav>
  )
}
```

**각각의 사용 시점:**

| API | 사용 사례 |
|-----|----------|
| `prefetchDNS` | 나중에 연결할 서드파티 도메인 |
| `preconnect` | 곧바로 데이터를 가져올 API 또는 CDN |
| `preload` | 현재 페이지에 필요한 핵심 리소스 |
| `preloadModule` | 다음에 이동할 가능성이 높은 화면의 JS 모듈 |
| `preinit` | 일찍 실행되어야 하는 스타일시트/스크립트 |
| `preinitModule` | 일찍 실행되어야 하는 ES 모듈 |

참고: [React DOM Resource Preloading APIs](https://react.dev/reference/react-dom#resource-preloading-apis)
