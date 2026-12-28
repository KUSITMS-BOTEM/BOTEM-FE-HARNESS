---
title: 앱 초기화는 마운트마다가 아니라 한 번만 하기
impact: LOW-MEDIUM
impactDescription: 개발 환경에서의 중복 초기화를 방지한다
tags: initialization, useEffect, app-startup, side-effects
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/advanced-init-once.md (MIT, © Vercel) -->

## 앱 초기화는 마운트마다가 아니라 한 번만 하기

앱 로드당 한 번만 실행해야 하는 앱 전역 초기화를 컴포넌트의 `useEffect([])` 안에 두지 않는다. 컴포넌트는 리마운트될 수 있고 Effect는 다시 실행된다. 대신 모듈 수준 가드를 쓰거나 진입 모듈의 최상위에서 초기화한다.

**잘못된 예 (개발 환경에서 두 번 실행되고 리마운트 시 다시 실행된다):**

```tsx
function Comp() {
  useEffect(() => {
    loadFromStorage()
    checkAuthToken()
  }, [])

  // ...
}
```

**올바른 예 (앱 로드당 한 번):**

```tsx
let didInit = false

function Comp() {
  useEffect(() => {
    if (didInit) return
    didInit = true
    loadFromStorage()
    checkAuthToken()
  }, [])

  // ...
}
```

참고: [Initializing the application](https://react.dev/learn/you-might-not-need-an-effect#initializing-the-application)
