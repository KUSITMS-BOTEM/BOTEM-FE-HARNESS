---
title: 반복문에서 프로퍼티 접근 캐싱
impact: LOW-MEDIUM
impactDescription: 조회 횟수 감소
tags: javascript, loops, optimization, caching
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-cache-property-access.md (MIT, © Vercel) -->

## 반복문에서 프로퍼티 접근 캐싱

자주 실행되는 경로에서는 객체 프로퍼티 조회를 캐싱한다.

**잘못된 예 (조회 3회 × N번 반복):**

```typescript
for (let i = 0; i < arr.length; i++) {
  process(obj.config.settings.value)
}
```

**올바른 예 (조회 총 1회):**

```typescript
const value = obj.config.settings.value
const len = arr.length
for (let i = 0; i < len; i++) {
  process(value)
}
```
