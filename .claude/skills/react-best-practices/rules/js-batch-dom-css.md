---
title: 레이아웃 스래싱 피하기
impact: MEDIUM
impactDescription: 강제 동기 레이아웃 방지, 성능 병목 감소
tags: javascript, dom, css, performance, reflow, layout-thrashing
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-batch-dom-css.md (MIT, © Vercel) -->

## 레이아웃 스래싱 피하기

스타일 쓰기와 레이아웃 읽기를 번갈아 하지 않는다. 스타일 변경 사이에 레이아웃 속성(`offsetWidth`, `getBoundingClientRect()`, `getComputedStyle()` 등)을 읽으면 브라우저는 동기 리플로우를 강제로 실행한다.

**괜찮은 예 (브라우저가 스타일 변경을 일괄 처리한다):**
```typescript
function updateElementStyles(element: HTMLElement) {
  // 각 줄이 스타일을 무효화하지만, 브라우저가 재계산을 일괄 처리한다
  element.style.width = '100px'
  element.style.height = '200px'
  element.style.backgroundColor = 'blue'
  element.style.border = '1px solid black'
}
```

**잘못된 예 (읽기와 쓰기가 섞여 리플로우가 강제된다):**
```typescript
function layoutThrashing(element: HTMLElement) {
  element.style.width = '100px'
  const width = element.offsetWidth  // 리플로우 강제
  element.style.height = '200px'
  const height = element.offsetHeight  // 리플로우 한 번 더 강제
}
```

**올바른 예 (쓰기를 일괄 처리한 뒤 한 번 읽는다):**
```typescript
function updateElementStyles(element: HTMLElement) {
  // 모든 쓰기를 한데 모은다
  element.style.width = '100px'
  element.style.height = '200px'
  element.style.backgroundColor = 'blue'
  element.style.border = '1px solid black'
  
  // 모든 쓰기가 끝난 뒤 읽는다 (리플로우 한 번)
  const { width, height } = element.getBoundingClientRect()
}
```

**올바른 예 (읽기를 일괄 처리한 뒤 쓴다):**
```typescript
function avoidThrashing(element: HTMLElement) {
  // 읽기 단계 - 모든 레이아웃 조회를 먼저
  const rect1 = element.getBoundingClientRect()
  const offsetWidth = element.offsetWidth
  const offsetHeight = element.offsetHeight
  
  // 쓰기 단계 - 모든 스타일 변경을 나중에
  element.style.width = '100px'
  element.style.height = '200px'
}
```

**더 나은 방법: CSS 클래스 사용**
```css
.highlighted-box {
  width: 100px;
  height: 200px;
  background-color: blue;
  border: 1px solid black;
}
```
```typescript
function updateElementStyles(element: HTMLElement) {
  element.classList.add('highlighted-box')
  
  const { width, height } = element.getBoundingClientRect()
}
```

**React 예시:**
```tsx
// 잘못된 예: 스타일 변경과 레이아웃 조회를 번갈아 한다
function Box({ isHighlighted }: { isHighlighted: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (ref.current && isHighlighted) {
      ref.current.style.width = '100px'
      const width = ref.current.offsetWidth // 레이아웃 강제
      ref.current.style.height = '200px'
    }
  }, [isHighlighted])
  
  return <div ref={ref}>Content</div>
}

// 올바른 예: 클래스 토글
function Box({ isHighlighted }: { isHighlighted: boolean }) {
  return (
    <div className={isHighlighted ? 'highlighted-box' : ''}>
      Content
    </div>
  )
}
```

가능하면 인라인 스타일보다 CSS 클래스를 우선한다. CSS 파일은 브라우저가 캐시하며, 클래스는 관심사를 더 잘 분리하고 유지보수하기 쉽다.

레이아웃을 강제하는 연산에 대한 자세한 정보는 [this gist](https://gist.github.com/paulirish/5d52fb081b3570c81e3a)와 [CSS Triggers](https://csstriggers.com/)를 참고한다.
