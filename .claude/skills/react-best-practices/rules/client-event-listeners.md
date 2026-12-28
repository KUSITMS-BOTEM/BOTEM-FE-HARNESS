---
title: 전역 이벤트 리스너 중복 제거
impact: LOW
impactDescription: N개 컴포넌트에 리스너 하나
tags: client, event-listeners, subscription
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/client-event-listeners.md (MIT, © Vercel) · 보탬: SWR 예시를 모듈 리스너로 교체 -->

## 전역 이벤트 리스너 중복 제거

모듈 수준 리스너 하나를 등록하고 구독자에게 분배한다.

**잘못된 예 (N개 인스턴스 = N개 리스너):**

```tsx
function useKeyboardShortcut(key: string, callback: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === key) {
        callback()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [key, callback])
}
```

`useKeyboardShortcut` 훅을 여러 번 사용하면 인스턴스마다 새 리스너를 등록한다.

**올바른 예 (N개 인스턴스 = 1개 리스너):**

```tsx
const callbacks = new Set<(e: KeyboardEvent) => void>()
const dispatch = (e: KeyboardEvent) => callbacks.forEach(cb => cb(e))

function subscribeKeydown(callback: (e: KeyboardEvent) => void) {
  if (callbacks.size === 0) window.addEventListener('keydown', dispatch)
  callbacks.add(callback)
  return () => {
    callbacks.delete(callback)
    if (callbacks.size === 0) window.removeEventListener('keydown', dispatch)
  }
}

function useKeyboardShortcut(key: string, callback: () => void) {
  useEffect(
    () => subscribeKeydown(e => { if (e.metaKey && e.key === key) callback() }),
    [key, callback],
  )
}
```
