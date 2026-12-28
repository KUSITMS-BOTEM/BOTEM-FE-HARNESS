---
title: 비용이 큰 파생 렌더에는 useDeferredValue 사용하기
impact: MEDIUM
impactDescription: 무거운 연산 중에도 입력 반응성을 유지한다
tags: rerender, useDeferredValue, optimization, concurrent
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-use-deferred-value.md (MIT, © Vercel) -->

## 비용이 큰 파생 렌더에는 useDeferredValue 사용하기

사용자 입력이 비용이 큰 연산이나 렌더를 유발하면 `useDeferredValue`로 입력 반응성을 유지한다. 지연값은 뒤따라 갱신되므로 React가 입력 업데이트를 우선 처리하고, 비용이 큰 결과는 유휴 시에 렌더할 수 있다.

**잘못된 예 (필터링 중 입력이 버벅인다):**

```tsx
function Search({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('')
  const filtered = items.filter(item => fuzzyMatch(item, query))

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <ResultsList results={filtered} />
    </>
  )
}
```

**올바른 예 (입력은 빠릿하게 유지되고 결과는 준비되면 렌더된다):**

```tsx
function Search({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const filtered = useMemo(
    () => items.filter(item => fuzzyMatch(item, deferredQuery)),
    [items, deferredQuery]
  )
  const isStale = query !== deferredQuery

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <div style={{ opacity: isStale ? 0.7 : 1 }}>
        <ResultsList results={filtered} />
      </div>
    </>
  )
}
```

**사용 시점:**

- 큰 목록의 필터링/검색
- 입력에 반응하는 비용이 큰 시각화(차트, 그래프)
- 눈에 띄는 렌더 지연을 일으키는 모든 파생 상태

**참고:** 비용이 큰 연산은 지연값을 의존성으로 하는 `useMemo`로 감싼다. 그렇지 않으면 여전히 매 렌더마다 실행된다.

참고: [React useDeferredValue](https://react.dev/reference/react/useDeferredValue)
