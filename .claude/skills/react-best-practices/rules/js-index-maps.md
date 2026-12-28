---
title: 반복 조회를 위한 인덱스 Map 만들기
impact: LOW-MEDIUM
impactDescription: 1M 연산을 2K 연산으로
tags: javascript, map, indexing, optimization, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-index-maps.md (MIT, © Vercel) -->

## 반복 조회를 위한 인덱스 Map 만들기

같은 키로 `.find()`를 여러 번 호출한다면 Map을 사용한다.

**잘못된 예 (조회당 O(n)):**

```typescript
function processOrders(orders: Order[], users: User[]) {
  return orders.map(order => ({
    ...order,
    user: users.find(u => u.id === order.userId)
  }))
}
```

**올바른 예 (조회당 O(1)):**

```typescript
function processOrders(orders: Order[], users: User[]) {
  const userById = new Map(users.map(u => [u.id, u]))

  return orders.map(order => ({
    ...order,
    user: userById.get(order.userId)
  }))
}
```

Map을 한 번 만들면(O(n)) 이후 모든 조회는 O(1)이다.
주문 1000건 × 사용자 1000명의 경우: 1M 연산 → 2K 연산.
