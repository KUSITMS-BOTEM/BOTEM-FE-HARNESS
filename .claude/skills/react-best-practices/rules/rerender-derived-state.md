---
title: 파생 상태 구독하기
impact: MEDIUM
impactDescription: 리렌더 빈도를 줄인다
tags: rerender, derived-state, media-query, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-derived-state.md (MIT, © Vercel) -->

## 파생 상태 구독하기

리렌더 빈도를 줄이려면 연속적인 값 대신 파생된 boolean 상태를 구독한다.

**잘못된 예 (픽셀이 바뀔 때마다 리렌더한다):**

```tsx
function Sidebar() {
  const width = useWindowWidth()  // 계속 갱신된다
  const isMobile = width < 768
  return <nav className={isMobile ? 'mobile' : 'desktop'} />
}
```

**올바른 예 (boolean이 바뀔 때만 리렌더한다):**

```tsx
function Sidebar() {
  const isMobile = useMediaQuery('(max-width: 767px)')
  return <nav className={isMobile ? 'mobile' : 'desktop'} />
}
```
