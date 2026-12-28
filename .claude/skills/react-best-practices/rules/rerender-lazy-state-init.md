---
title: 지연 state 초기화 사용하기
impact: MEDIUM
impactDescription: 매 렌더마다 연산이 낭비된다
tags: react, hooks, useState, performance, initialization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-lazy-state-init.md (MIT, © Vercel) -->

## 지연 state 초기화 사용하기

비용이 큰 초기값은 `useState`에 함수로 전달한다. 함수 형태가 아니면 값은 한 번만 쓰이는데도 초기화 코드가 매 렌더마다 실행된다.

**잘못된 예 (매 렌더마다 실행된다):**

```tsx
function FilteredList({ items }: { items: Item[] }) {
  // buildSearchIndex()가 초기화 이후에도 매 렌더마다 실행된다
  const [searchIndex, setSearchIndex] = useState(buildSearchIndex(items))
  const [query, setQuery] = useState('')
  
  // query가 바뀌면 buildSearchIndex가 불필요하게 다시 실행된다
  return <SearchResults index={searchIndex} query={query} />
}

function UserProfile() {
  // JSON.parse가 매 렌더마다 실행된다
  const [settings, setSettings] = useState(
    JSON.parse(localStorage.getItem('settings') || '{}')
  )
  
  return <SettingsForm settings={settings} onChange={setSettings} />
}
```

**올바른 예 (한 번만 실행된다):**

```tsx
function FilteredList({ items }: { items: Item[] }) {
  // buildSearchIndex()는 첫 렌더에서만 실행된다
  const [searchIndex, setSearchIndex] = useState(() => buildSearchIndex(items))
  const [query, setQuery] = useState('')
  
  return <SearchResults index={searchIndex} query={query} />
}

function UserProfile() {
  // JSON.parse는 첫 렌더에서만 실행된다
  const [settings, setSettings] = useState(() => {
    const stored = localStorage.getItem('settings')
    return stored ? JSON.parse(stored) : {}
  })
  
  return <SettingsForm settings={settings} onChange={setSettings} />
}
```

localStorage/sessionStorage에서 초기값을 계산하거나, 자료구조(인덱스, 맵)를 만들거나, DOM을 읽거나, 무거운 변환을 수행할 때는 지연 초기화를 사용한다.

단순한 원시값(`useState(0)`), 직접 참조(`useState(props.value)`), 비용이 낮은 리터럴(`useState({})`)에는 함수 형태가 필요 없다.
