---
title: 수동 로딩 상태 대신 useTransition을 사용한다
impact: LOW
impactDescription: 리렌더 감소 및 코드 명확성 향상
tags: rendering, transitions, useTransition, loading, state
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-usetransition-loading.md (MIT, © Vercel) -->

## 수동 로딩 상태 대신 useTransition을 사용한다

로딩 상태에는 수동 `useState` 대신 `useTransition`을 사용한다. 내장 `isPending` 상태를 제공하고 transition을 자동으로 관리한다.

**잘못된 예 (수동 로딩 상태):**

```tsx
function SearchResults() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const handleSearch = async (value: string) => {
    setIsLoading(true)
    setQuery(value)
    const data = await fetchResults(value)
    setResults(data)
    setIsLoading(false)
  }

  return (
    <>
      <input onChange={(e) => handleSearch(e.target.value)} />
      {isLoading && <Spinner />}
      <ResultsList results={results} />
    </>
  )
}
```

**올바른 예 (내장 pending 상태를 가진 useTransition):**

```tsx
import { useTransition, useState } from 'react'

function SearchResults() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isPending, startTransition] = useTransition()

  const handleSearch = (value: string) => {
    setQuery(value) // 입력값을 즉시 갱신
    
    startTransition(async () => {
      // 결과를 가져와 갱신
      const data = await fetchResults(value)
      setResults(data)
    })
  }

  return (
    <>
      <input onChange={(e) => handleSearch(e.target.value)} />
      {isPending && <Spinner />}
      <ResultsList results={results} />
    </>
  )
}
```

**장점:**

- **자동 pending 상태**: `setIsLoading(true/false)`를 수동으로 관리할 필요가 없다
- **에러 복원력**: transition에서 예외가 발생해도 pending 상태가 올바르게 초기화된다
- **더 나은 반응성**: 업데이트 중에도 UI가 계속 반응한다
- **중단 처리**: 새 transition이 대기 중인 이전 transition을 자동으로 취소한다

참고: [useTransition](https://react.dev/reference/react/useTransition)
