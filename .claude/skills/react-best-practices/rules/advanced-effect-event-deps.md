---
title: Effect Event를 의존성 배열에 넣지 않기
impact: LOW
impactDescription: 불필요한 Effect 재실행과 lint 오류를 방지한다
tags: advanced, hooks, useEffectEvent, dependencies, effects
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/advanced-effect-event-deps.md (MIT, © Vercel) -->

## Effect Event를 의존성 배열에 넣지 않기

Effect Event 함수는 안정적인 식별자를 갖지 않는다. 식별자는 의도적으로 매 렌더마다 바뀐다. `useEffectEvent`가 반환한 함수를 `useEffect` 의존성 배열에 포함하지 않는다. 실제 반응형 값은 의존성으로 유지하고, Effect Event는 Effect 본문이나 해당 Effect가 만든 구독 안에서 호출한다.

**잘못된 예 (Effect Event를 의존성에 추가한다):**

```tsx
import { useEffect, useEffectEvent } from 'react'

function ChatRoom({ roomId, onConnected }: {
  roomId: string
  onConnected: () => void
}) {
  const handleConnected = useEffectEvent(onConnected)

  useEffect(() => {
    const connection = createConnection(roomId)
    connection.on('connected', handleConnected)
    connection.connect()

    return () => connection.disconnect()
  }, [roomId, handleConnected])
}
```

Effect Event를 의존성에 포함하면 Effect가 매 렌더마다 재실행되고 React Hooks lint 규칙에 걸린다.

**올바른 예 (Effect Event가 아닌 반응형 값에 의존한다):**

```tsx
import { useEffect, useEffectEvent } from 'react'

function ChatRoom({ roomId, onConnected }: {
  roomId: string
  onConnected: () => void
}) {
  const handleConnected = useEffectEvent(onConnected)

  useEffect(() => {
    const connection = createConnection(roomId)
    connection.on('connected', handleConnected)
    connection.connect()

    return () => connection.disconnect()
  }, [roomId])
}
```

참고: [React useEffectEvent: Effect Event in deps](https://react.dev/reference/react/useEffectEvent#effect-event-in-deps)
