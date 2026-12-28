---
title: 중요하지 않은 작업은 requestIdleCallback으로 미루기
impact: MEDIUM
impactDescription: 백그라운드 작업 중에도 UI 응답성 유지
tags: javascript, performance, idle, scheduling, analytics
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-request-idle-callback.md (MIT, © Vercel) -->

## 중요하지 않은 작업은 requestIdleCallback으로 미루기

**영향도: MEDIUM (백그라운드 작업 중에도 UI 응답성 유지)**

`requestIdleCallback()`을 사용해 중요하지 않은 작업을 브라우저 유휴 시간에 예약한다. 메인 스레드를 사용자 인터랙션과 애니메이션에 비워 두어 버벅임을 줄이고 체감 성능을 높인다.

**잘못된 예 (사용자 인터랙션 중 메인 스레드를 막는다):**

```typescript
function handleSearch(query: string) {
  const results = searchItems(query)
  setResults(results)

  // 이 작업들은 메인 스레드를 즉시 막는다
  analytics.track('search', { query })
  saveToRecentSearches(query)
  prefetchTopResults(results.slice(0, 3))
}
```

**올바른 예 (중요하지 않은 작업을 유휴 시간으로 미룬다):**

```typescript
function handleSearch(query: string) {
  const results = searchItems(query)
  setResults(results)

  // 중요하지 않은 작업을 유휴 시간으로 미룬다
  requestIdleCallback(() => {
    analytics.track('search', { query })
  })

  requestIdleCallback(() => {
    saveToRecentSearches(query)
  })

  requestIdleCallback(() => {
    prefetchTopResults(results.slice(0, 3))
  })
}
```

**반드시 실행해야 하는 작업에는 timeout을 지정한다:**

```typescript
// 브라우저가 계속 바빠도 2초 안에 analytics가 실행되게 한다
requestIdleCallback(
  () => analytics.track('page_view', { path: location.pathname }),
  { timeout: 2000 }
)
```

**큰 작업 나누기:**

```typescript
function processLargeDataset(items: Item[]) {
  let index = 0

  function processChunk(deadline: IdleDeadline) {
    // 유휴 시간이 있는 동안 항목을 처리한다 (청크당 50ms 미만을 목표로 한다)
    while (index < items.length && deadline.timeRemaining() > 0) {
      processItem(items[index])
      index++
    }

    // 항목이 남아 있으면 다음 청크를 예약한다
    if (index < items.length) {
      requestIdleCallback(processChunk)
    }
  }

  requestIdleCallback(processChunk)
}
```

**미지원 브라우저를 위한 폴백:**

```typescript
const scheduleIdleWork = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1))

scheduleIdleWork(() => {
  // 중요하지 않은 작업
})
```

**사용하는 경우:**

- 분석 및 텔레메트리
- localStorage/IndexedDB에 상태 저장
- 다음에 일어날 가능성이 높은 동작을 위한 리소스 프리페치
- 급하지 않은 데이터 변환 처리
- 중요하지 않은 기능의 지연 초기화

**사용하지 않는 경우:**

- 즉각적인 피드백이 필요한 사용자 시작 동작
- 사용자가 기다리는 렌더링 업데이트
- 시간에 민감한 작업
