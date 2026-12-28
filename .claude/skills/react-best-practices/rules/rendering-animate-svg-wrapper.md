---
title: SVG 요소 대신 SVG 래퍼를 애니메이션한다
impact: LOW
impactDescription: 하드웨어 가속 활성화
tags: rendering, svg, css, animation, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-animate-svg-wrapper.md (MIT, © Vercel) -->

## SVG 요소 대신 SVG 래퍼를 애니메이션한다

많은 브라우저는 SVG 요소의 CSS3 애니메이션에 하드웨어 가속을 지원하지 않는다. SVG를 `<div>`로 감싸고 대신 래퍼를 애니메이션한다.

**잘못된 예 (SVG를 직접 애니메이션 - 하드웨어 가속 없음):**

```tsx
function LoadingSpinner() {
  return (
    <svg 
      className="animate-spin"
      width="24" 
      height="24" 
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" />
    </svg>
  )
}
```

**올바른 예 (래퍼 div를 애니메이션 - 하드웨어 가속):**

```tsx
function LoadingSpinner() {
  return (
    <div className="animate-spin">
      <svg 
        width="24" 
        height="24" 
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" />
      </svg>
    </div>
  )
}
```

이는 모든 CSS transform과 transition(`transform`, `opacity`, `translate`, `scale`, `rotate`)에 적용된다. 래퍼 div를 두면 브라우저가 GPU 가속을 사용해 더 부드럽게 애니메이션할 수 있다.
