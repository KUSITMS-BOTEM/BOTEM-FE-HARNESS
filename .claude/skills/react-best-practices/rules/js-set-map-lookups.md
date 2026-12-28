---
title: O(1) 조회에는 Set/Map 사용
impact: LOW-MEDIUM
impactDescription: O(n)에서 O(1)로
tags: javascript, set, map, data-structures, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-set-map-lookups.md (MIT, © Vercel) -->

## O(1) 조회에는 Set/Map 사용

포함 여부를 반복해서 확인할 때는 배열을 Set/Map으로 변환한다.

**잘못된 예 (확인당 O(n)):**

```typescript
const allowedIds = ['a', 'b', 'c', ...]
items.filter(item => allowedIds.includes(item.id))
```

**올바른 예 (확인당 O(1)):**

```typescript
const allowedIds = new Set(['a', 'b', 'c', ...])
items.filter(item => allowedIds.has(item.id))
```
