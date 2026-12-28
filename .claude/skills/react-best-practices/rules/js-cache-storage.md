---
title: Storage API 호출 캐싱
impact: LOW-MEDIUM
impactDescription: 비용이 큰 I/O 감소
tags: javascript, localStorage, storage, caching, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-cache-storage.md (MIT, © Vercel) -->

## Storage API 호출 캐싱

`localStorage`, `sessionStorage`, `document.cookie`는 동기식이며 비용이 크다. 읽은 값을 메모리에 캐싱한다.

**잘못된 예 (호출할 때마다 스토리지를 읽는다):**

```typescript
function getTheme() {
  return localStorage.getItem('theme') ?? 'light'
}
// 10번 호출 = 스토리지 읽기 10번
```

**올바른 예 (Map 캐시):**

```typescript
const storageCache = new Map<string, string | null>()

function getLocalStorage(key: string) {
  if (!storageCache.has(key)) {
    storageCache.set(key, localStorage.getItem(key))
  }
  return storageCache.get(key)
}

function setLocalStorage(key: string, value: string) {
  localStorage.setItem(key, value)
  storageCache.set(key, value)  // 캐시를 동기화한다
}
```

훅이 아닌 Map을 사용하면 React 컴포넌트뿐 아니라 유틸리티, 이벤트 핸들러 등 어디서나 동작한다.

**쿠키 캐싱:**

```typescript
let cookieCache: Record<string, string> | null = null

function getCookie(name: string) {
  if (!cookieCache) {
    cookieCache = Object.fromEntries(
      document.cookie.split('; ').map(c => c.split('='))
    )
  }
  return cookieCache[name]
}
```

**중요 (외부에서 변경되면 무효화한다):**

스토리지가 외부에서 바뀔 수 있다면(다른 탭, 서버가 설정한 쿠키) 캐시를 무효화한다:

```typescript
window.addEventListener('storage', (e) => {
  if (e.key) storageCache.delete(e.key)
})

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    storageCache.clear()
  }
})
```
