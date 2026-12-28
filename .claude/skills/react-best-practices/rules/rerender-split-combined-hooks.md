---
title: 결합된 훅 연산 분리하기
impact: MEDIUM
impactDescription: 독립적인 단계의 재계산을 방지한다
tags: rerender, useMemo, useEffect, dependencies, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-split-combined-hooks.md (MIT, © Vercel) -->

## 결합된 훅 연산 분리하기

하나의 훅에 의존성이 서로 다른 독립 작업이 여러 개 있으면 별도의 훅으로 분리한다. 결합된 훅은 일부 작업이 바뀐 값을 사용하지 않더라도, 어떤 의존성이든 바뀌면 모든 작업을 다시 실행한다.

**잘못된 예 (`sortOrder`를 바꾸면 필터링도 다시 계산한다):**

```tsx
const sortedProducts = useMemo(() => {
  const filtered = products.filter((p) => p.category === category)
  const sorted = filtered.toSorted((a, b) =>
    sortOrder === "asc" ? a.price - b.price : b.price - a.price
  )
  return sorted
}, [products, category, sortOrder])
```

**올바른 예 (필터링은 products나 category가 바뀔 때만 다시 계산한다):**

```tsx
const filteredProducts = useMemo(
  () => products.filter((p) => p.category === category),
  [products, category]
)

const sortedProducts = useMemo(
  () =>
    filteredProducts.toSorted((a, b) =>
      sortOrder === "asc" ? a.price - b.price : b.price - a.price
    ),
  [filteredProducts, sortOrder]
)
```

이 패턴은 관련 없는 부수 효과를 결합한 `useEffect`에도 적용된다.

**잘못된 예 (어느 의존성이 바뀌어도 두 효과가 모두 실행된다):**

```tsx
useEffect(() => {
  analytics.trackPageView(pathname)
  document.title = `${pageTitle} | My App`
}, [pathname, pageTitle])
```

**올바른 예 (효과가 독립적으로 실행된다):**

```tsx
useEffect(() => {
  analytics.trackPageView(pathname)
}, [pathname])

useEffect(() => {
  document.title = `${pageTitle} | My App`
}, [pageTitle])
```

**참고:** 프로젝트에 [React Compiler](https://react.dev/learn/react-compiler)가 활성화되어 있으면 의존성 추적을 자동으로 최적화하므로 이런 경우 중 일부는 대신 처리해 줄 수 있다.
