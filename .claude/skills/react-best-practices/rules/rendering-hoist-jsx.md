---
title: 정적 JSX 요소를 호이스팅한다
impact: LOW
impactDescription: 재생성 방지
tags: rendering, jsx, static, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-hoist-jsx.md (MIT, © Vercel) -->

## 정적 JSX 요소를 호이스팅한다

정적 JSX를 컴포넌트 밖으로 추출해 재생성을 피한다.

**잘못된 예 (렌더마다 요소를 다시 생성):**

```tsx
function LoadingSkeleton() {
  return <div className="animate-pulse h-20 bg-gray-200" />
}

function Container() {
  return (
    <div>
      {loading && <LoadingSkeleton />}
    </div>
  )
}
```

**올바른 예 (같은 요소를 재사용):**

```tsx
const loadingSkeleton = (
  <div className="animate-pulse h-20 bg-gray-200" />
)

function Container() {
  return (
    <div>
      {loading && loadingSkeleton}
    </div>
  )
}
```

렌더마다 다시 생성하면 비용이 클 수 있는 크고 정적인 SVG 노드에 특히 유용하다.

**참고:** 프로젝트에 [React Compiler](https://react.dev/learn/react-compiler)가 활성화되어 있으면, 컴파일러가 정적 JSX 요소를 자동으로 호이스팅하고 컴포넌트 리렌더를 최적화하므로 수동 호이스팅은 필요 없다.
