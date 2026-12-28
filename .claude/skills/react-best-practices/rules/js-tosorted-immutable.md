---
title: 불변성을 위해 sort() 대신 toSorted() 사용
impact: MEDIUM-HIGH
impactDescription: React state의 변경(mutation) 버그 방지
tags: javascript, arrays, immutability, react, state, mutation
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-tosorted-immutable.md (MIT, © Vercel) -->

## 불변성을 위해 sort() 대신 toSorted() 사용

`.sort()`는 배열을 제자리에서 변경하므로 React state와 props에서 버그를 일으킬 수 있다. `.toSorted()`를 사용해 원본 변경 없이 정렬된 새 배열을 만든다.

**잘못된 예 (원본 배열을 변경한다):**

```typescript
function UserList({ users }: { users: User[] }) {
  // users prop 배열을 변경한다!
  const sorted = useMemo(
    () => users.sort((a, b) => a.name.localeCompare(b.name)),
    [users]
  )
  return <div>{sorted.map(renderUser)}</div>
}
```

**올바른 예 (새 배열을 만든다):**

```typescript
function UserList({ users }: { users: User[] }) {
  // 정렬된 새 배열을 만들고 원본은 그대로 둔다
  const sorted = useMemo(
    () => users.toSorted((a, b) => a.name.localeCompare(b.name)),
    [users]
  )
  return <div>{sorted.map(renderUser)}</div>
}
```

**React에서 이것이 중요한 이유:**

1. props/state 변경은 React의 불변성 모델을 깨뜨린다 - React는 props와 state를 읽기 전용으로 다루기를 기대한다
2. stale closure 버그를 일으킨다 - 클로저(콜백, effect) 안에서 배열을 변경하면 예상치 못한 동작이 생길 수 있다

**브라우저 지원 (구형 브라우저용 폴백):**

`.toSorted()`는 모든 최신 브라우저(Chrome 110+, Safari 16+, Firefox 115+, Node.js 20+)에서 사용할 수 있다. 구형 환경에서는 spread 연산자를 사용한다:

```typescript
// 구형 브라우저용 폴백
const sorted = [...items].sort((a, b) => a.value - b.value)
```

**그 밖의 불변 배열 메서드:**

- `.toSorted()` - 불변 정렬
- `.toReversed()` - 불변 역순
- `.toSpliced()` - 불변 splice
- `.with()` - 불변 요소 교체
