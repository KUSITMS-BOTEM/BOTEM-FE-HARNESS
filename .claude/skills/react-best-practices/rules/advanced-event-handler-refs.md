---
title: 이벤트 핸들러를 Ref에 저장하기
impact: LOW
impactDescription: 안정적인 구독
tags: advanced, hooks, refs, event-handlers, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/advanced-event-handler-refs.md (MIT, © Vercel) -->

## 이벤트 핸들러를 Ref에 저장하기

콜백이 바뀌어도 다시 구독하지 않아야 하는 Effect에서 콜백을 사용할 때는 ref에 저장한다.

**잘못된 예 (매 렌더마다 다시 구독한다):**

```tsx
function useWindowEvent(event: string, handler: (e) => void) {
  useEffect(() => {
    window.addEventListener(event, handler)
    return () => window.removeEventListener(event, handler)
  }, [event, handler])
}
```

**올바른 예 (안정적인 구독):**

```tsx
function useWindowEvent(event: string, handler: (e) => void) {
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    const listener = (e) => handlerRef.current(e)
    window.addEventListener(event, listener)
    return () => window.removeEventListener(event, listener)
  }, [event])
}
```

**대안: 최신 React를 사용한다면 `useEffectEvent`를 사용한다:**

```tsx
import { useEffectEvent } from 'react'

function useWindowEvent(event: string, handler: (e) => void) {
  const onEvent = useEffectEvent(handler)

  useEffect(() => {
    window.addEventListener(event, onEvent)
    return () => window.removeEventListener(event, onEvent)
  }, [event])
}
```

`useEffectEvent`는 같은 패턴에 더 깔끔한 API를 제공한다. 항상 최신 버전의 핸들러를 호출하는 안정적인 함수 참조를 만든다.
