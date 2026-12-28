---
title: 일시적인 값에는 useRef 사용하기
impact: MEDIUM
impactDescription: 빈번한 업데이트에서 불필요한 리렌더를 방지한다
tags: rerender, useref, state, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-use-ref-transient-values.md (MIT, © Vercel) -->

## 일시적인 값에는 useRef 사용하기

값이 자주 바뀌고 갱신할 때마다 리렌더할 필요가 없다면(예: 마우스 트래커, 인터벌, 일시적인 플래그) `useState` 대신 `useRef`에 저장한다. 컴포넌트 state는 UI에 사용하고, ref는 DOM에 인접한 임시 값에 사용한다. ref를 갱신해도 리렌더가 발생하지 않는다.

**잘못된 예 (업데이트마다 렌더한다):**

```tsx
function Tracker() {
  const [lastX, setLastX] = useState(0)

  useEffect(() => {
    const onMove = (e: MouseEvent) => setLastX(e.clientX)
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: lastX,
        width: 8,
        height: 8,
        background: 'black',
      }}
    />
  )
}
```

**올바른 예 (추적에 리렌더가 없다):**

```tsx
function Tracker() {
  const lastXRef = useRef(0)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      lastXRef.current = e.clientX
      const node = dotRef.current
      if (node) {
        node.style.transform = `translateX(${e.clientX}px)`
      }
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <div
      ref={dotRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: 8,
        height: 8,
        background: 'black',
        transform: 'translateX(0px)',
      }}
    />
  )
}
```
