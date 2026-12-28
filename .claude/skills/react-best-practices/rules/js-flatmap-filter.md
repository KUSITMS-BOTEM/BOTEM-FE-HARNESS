---
title: flatMap으로 map과 filter를 한 번에 처리
impact: LOW-MEDIUM
impactDescription: 중간 배열 제거
tags: javascript, arrays, flatMap, filter, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-flatmap-filter.md (MIT, © Vercel) -->

## flatMap으로 map과 filter를 한 번에 처리

**영향도: LOW-MEDIUM (중간 배열 제거)**

`.map().filter(Boolean)`을 체이닝하면 중간 배열이 생기고 두 번 순회한다. `.flatMap()`을 사용해 한 번의 순회로 변환과 필터링을 한다.

**잘못된 예 (2번 순회, 중간 배열):**

```typescript
const userNames = users
  .map(user => user.isActive ? user.name : null)
  .filter(Boolean)
```

**올바른 예 (1번 순회, 중간 배열 없음):**

```typescript
const userNames = users.flatMap(user =>
  user.isActive ? [user.name] : []
)
```

**추가 예시:**

```typescript
// 응답에서 유효한 이메일 추출
// 이전
const emails = responses
  .map(r => r.success ? r.data.email : null)
  .filter(Boolean)

// 이후
const emails = responses.flatMap(r =>
  r.success ? [r.data.email] : []
)

// 유효한 숫자 파싱 및 필터링
// 이전
const numbers = strings
  .map(s => parseInt(s, 10))
  .filter(n => !isNaN(n))

// 이후
const numbers = strings.flatMap(s => {
  const n = parseInt(s, 10)
  return isNaN(n) ? [] : [n]
})
```

**사용하는 경우:**
- 항목을 변환하면서 일부를 걸러낼 때
- 일부 입력이 출력을 만들지 않는 조건부 매핑
- 유효하지 않은 입력을 건너뛰어야 하는 파싱/검증
