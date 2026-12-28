---
title: 최솟값/최댓값은 정렬 대신 반복문 사용
impact: LOW
impactDescription: O(n log n) 대신 O(n)
tags: javascript, arrays, performance, sorting, algorithms
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-min-max-loop.md (MIT, © Vercel) -->

## 최솟값/최댓값은 정렬 대신 반복문 사용

가장 작거나 큰 요소를 찾는 데는 배열을 한 번만 순회하면 된다. 정렬은 낭비이며 더 느리다.

**잘못된 예 (O(n log n) - 최신 항목을 찾으려고 정렬):**

```typescript
interface Project {
  id: string
  name: string
  updatedAt: number
}

function getLatestProject(projects: Project[]) {
  const sorted = [...projects].sort((a, b) => b.updatedAt - a.updatedAt)
  return sorted[0]
}
```

최댓값 하나를 찾으려고 배열 전체를 정렬한다.

**잘못된 예 (O(n log n) - 가장 오래된 것과 최신 것을 위해 정렬):**

```typescript
function getOldestAndNewest(projects: Project[]) {
  const sorted = [...projects].sort((a, b) => a.updatedAt - b.updatedAt)
  return { oldest: sorted[0], newest: sorted[sorted.length - 1] }
}
```

최솟값/최댓값만 필요한데도 여전히 불필요하게 정렬한다.

**올바른 예 (O(n) - 단일 반복문):**

```typescript
function getLatestProject(projects: Project[]) {
  if (projects.length === 0) return null
  
  let latest = projects[0]
  
  for (let i = 1; i < projects.length; i++) {
    if (projects[i].updatedAt > latest.updatedAt) {
      latest = projects[i]
    }
  }
  
  return latest
}

function getOldestAndNewest(projects: Project[]) {
  if (projects.length === 0) return { oldest: null, newest: null }
  
  let oldest = projects[0]
  let newest = projects[0]
  
  for (let i = 1; i < projects.length; i++) {
    if (projects[i].updatedAt < oldest.updatedAt) oldest = projects[i]
    if (projects[i].updatedAt > newest.updatedAt) newest = projects[i]
  }
  
  return { oldest, newest }
}
```

배열을 한 번만 순회하며, 복사도 정렬도 없다.

**대안 (작은 배열에는 Math.min/Math.max):**

```typescript
const numbers = [5, 2, 8, 1, 9]
const min = Math.min(...numbers)
const max = Math.max(...numbers)
```

작은 배열에서는 동작하지만, 아주 큰 배열에서는 spread 연산자의 한계 때문에 더 느리거나 에러가 발생할 수 있다. 최대 배열 길이는 Chrome 143에서 약 124000, Safari 18에서 약 638000이며, 정확한 수치는 다를 수 있다 - [the fiddle](https://jsfiddle.net/qw1jabsx/4/)를 참고한다. 안정성을 위해서는 반복문 방식을 사용한다.
