---
title: 정적 분석이 가능한 경로를 우선한다
impact: HIGH
impactDescription: 의도치 않게 넓어지는 번들과 파일 추적 방지
tags: bundle, nextjs, vite, webpack, rollup, esbuild, path
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-analyzable-paths.md (MIT, © Vercel) -->

## 정적 분석이 가능한 경로를 우선한다

빌드 도구는 import 경로와 파일 시스템 경로가 빌드 시점에 명확할 때 가장 잘 동작한다. 실제 경로를 변수에 숨기거나 지나치게 동적으로 조합하면, 도구는 가능한 파일을 폭넓게 포함하거나, import를 분석할 수 없다고 경고하거나, 안전을 위해 파일 추적 범위를 넓혀야 한다.

접근 가능한 파일 집합이 좁고 예측 가능하도록 명시적인 맵이나 리터럴 경로를 우선한다. `import()`로 모듈을 고를 때든 서버/빌드 코드에서 파일을 읽을 때든 같은 규칙이다.

분석 범위가 지나치게 넓어지면 실제 비용이 발생한다.
- 더 큰 서버 번들
- 더 느린 빌드
- 더 나쁜 콜드 스타트
- 더 많은 메모리 사용

### Import 경로

**잘못된 예 (번들러가 무엇이 import될지 알 수 없다):**

```ts
const PAGE_MODULES = {
  home: './pages/home',
  settings: './pages/settings',
} as const

const Page = await import(PAGE_MODULES[pageName])
```

**올바른 예 (허용된 모듈의 명시적인 맵을 사용한다):**

```ts
const PAGE_MODULES = {
  home: () => import('./pages/home'),
  settings: () => import('./pages/settings'),
} as const

const Page = await PAGE_MODULES[pageName]()
```

### 파일 시스템 경로

**잘못된 예 (값이 2개인 enum이어도 최종 경로는 정적 분석에서 가려진다):**

```ts
const baseDir = path.join(process.cwd(), 'content/' + contentKind)
```

**올바른 예 (각 최종 경로를 호출 지점에서 리터럴로 작성한다):**

```ts
const baseDir =
  kind === ContentKind.Blog
    ? path.join(process.cwd(), 'content/blog')
    : path.join(process.cwd(), 'content/docs')
```

Next.js 서버 코드에서는 output file tracing에도 영향이 있다. Next.js는 `import`, `require`, `fs` 사용을 정적으로 분석하므로 `path.join(process.cwd(), someVar)`는 추적되는 파일 집합을 넓힐 수 있다.

참고: [Next.js output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [Next.js dynamic imports](https://nextjs.org/learn/seo/dynamic-imports), [Vite features](https://vite.dev/guide/features.html), [esbuild API](https://esbuild.github.io/api/), [Rollup dynamic import vars](https://www.npmjs.com/package/@rollup/plugin-dynamic-import-vars), [Webpack dependency management](https://webpack.js.org/guides/dependency-management/)
