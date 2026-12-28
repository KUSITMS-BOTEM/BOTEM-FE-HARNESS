---
title: 여러 배열 순회 합치기
impact: LOW-MEDIUM
impactDescription: 순회 횟수 감소
tags: javascript, arrays, loops, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-combine-iterations.md (MIT, © Vercel) -->

## 여러 배열 순회 합치기

`.filter()`나 `.map()`을 여러 번 호출하면 배열을 여러 번 순회한다. 하나의 반복문으로 합친다.

**잘못된 예 (3번 순회):**

```typescript
const admins = users.filter(u => u.isAdmin)
const testers = users.filter(u => u.isTester)
const inactive = users.filter(u => !u.isActive)
```

**올바른 예 (1번 순회):**

```typescript
const admins: User[] = []
const testers: User[] = []
const inactive: User[] = []

for (const user of users) {
  if (user.isAdmin) admins.push(user)
  if (user.isTester) testers.push(user)
  if (!user.isActive) inactive.push(user)
}
```
