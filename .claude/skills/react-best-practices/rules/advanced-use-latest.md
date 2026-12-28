---
title: 안정적인 콜백 참조를 위한 useEffectEvent
impact: LOW
impactDescription: Effect 재실행을 방지한다
tags: advanced, hooks, useEffectEvent, refs, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/advanced-use-latest.md (MIT, © Vercel) -->

## 안정적인 콜백 참조를 위한 useEffectEvent

의존성 배열에 추가하지 않고 콜백에서 최신 값에 접근한다. stale closure를 피하면서 Effect 재실행을 방지한다.

**잘못된 예 (콜백이 바뀔 때마다 Effect가 재실행된다):**

```tsx
function SearchInput({ onSearch }: { onSearch: (q: string) => void }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timeout = setTimeout(() => onSearch(query), 300)
    return () => clearTimeout(timeout)
  }, [query, onSearch])
}
```

**올바른 예 (React의 useEffectEvent를 사용한다):**

```tsx
import { useEffectEvent } from 'react';

function SearchInput({ onSearch }: { onSearch: (q: string) => void }) {
  const [query, setQuery] = useState('')
  const onSearchEvent = useEffectEvent(onSearch)

  useEffect(() => {
    const timeout = setTimeout(() => onSearchEvent(query), 300)
    return () => clearTimeout(timeout)
  }, [query])
}
```
