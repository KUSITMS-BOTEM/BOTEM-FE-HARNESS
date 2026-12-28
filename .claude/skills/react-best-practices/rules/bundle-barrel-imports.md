---
title: Barrel 파일 import를 피한다
impact: CRITICAL
impactDescription: 200-800ms의 import 비용, 느린 빌드
tags: bundle, imports, tree-shaking, barrel-files, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-barrel-imports.md (MIT, © Vercel) -->

## Barrel 파일 import를 피한다

사용하지 않는 모듈 수천 개가 로드되지 않도록 barrel 파일이 아니라 소스 파일에서 직접 import한다. **Barrel 파일**은 여러 모듈을 다시 export하는 진입점이다(예: `export * from './module'`을 하는 `index.js`).

인기 있는 아이콘·컴포넌트 라이브러리는 진입 파일에 **최대 10,000개의 re-export**를 가질 수 있다. 많은 React 패키지는 **import하는 데만 200-800ms가 걸리며**, 개발 속도와 프로덕션 콜드 스타트 모두에 영향을 준다.

**tree-shaking이 도움이 안 되는 이유:** 라이브러리가 external(번들에 포함하지 않음)로 표시되면 번들러가 최적화할 수 없다. tree-shaking을 위해 번들에 포함하면 전체 모듈 그래프를 분석하느라 빌드가 훨씬 느려진다.

**잘못된 예 (라이브러리 전체를 import한다):**

```tsx
import { Check, X, Menu } from 'lucide-react'
// 모듈 1,583개를 로드, 개발 모드에서 약 2.8초 추가
// 런타임 비용: 콜드 스타트마다 200-800ms

import { Button, TextField } from '@mui/material'
// 모듈 2,225개를 로드, 개발 모드에서 약 4.2초 추가
```

**올바른 예 - Next.js 13.5+ (권장):**

```js
// next.config.js - 빌드 시점에 barrel import를 자동으로 최적화한다
module.exports = {
  experimental: {
    optimizePackageImports: ['lucide-react', '@mui/material']
  }
}
```

```tsx
// 일반 import를 그대로 쓴다 - Next.js가 직접 import로 변환한다
import { Check, X, Menu } from 'lucide-react'
// TypeScript를 완전히 지원하며 경로를 직접 다룰 필요가 없다
```

TypeScript 타입 안전성과 에디터 자동 완성을 유지하면서 barrel import 비용도 없애므로 권장하는 방식이다.

**올바른 예 - 직접 import (Next.js가 아닌 프로젝트):**

```tsx
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
// 사용하는 것만 로드한다
```

> **TypeScript 주의:** 일부 라이브러리(특히 `lucide-react`)는 깊은 import 경로에 대한 `.d.ts` 파일을 제공하지 않는다. `lucide-react/dist/esm/icons/check`에서 import하면 암묵적 `any` 타입이 되어 `strict`나 `noImplicitAny`에서 오류가 난다. 가능하면 `optimizePackageImports`를 우선하고, 직접 import를 쓰기 전에 라이브러리가 하위 경로의 타입을 export하는지 확인한다.

이 최적화들로 개발 서버 부팅이 15-70% 빨라지고, 빌드가 28% 빨라지고, 콜드 스타트가 40% 빨라지며, HMR이 크게 빨라진다.

흔히 영향을 받는 라이브러리: `lucide-react`, `@mui/material`, `@mui/icons-material`, `@tabler/icons-react`, `react-icons`, `@headlessui/react`, `@radix-ui/react-*`, `lodash`, `ramda`, `date-fns`, `rxjs`, `react-use`.

참고: [Next.js에서 패키지 import를 최적화한 방법](https://vercel.com/blog/how-we-optimized-package-imports-in-next-js)
