---
title: 필요할 때까지 await를 미룬다
impact: HIGH
impactDescription: 사용하지 않는 코드 경로의 블로킹 방지
tags: async, await, conditional, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/async-defer-await.md (MIT, © Vercel) -->

## 필요할 때까지 await를 미룬다

`await` 작업을 실제로 사용하는 분기 안으로 옮겨, 필요 없는 코드 경로가 블로킹되지 않게 한다.

**잘못된 예 (두 분기 모두 블로킹):**

```typescript
async function handleRequest(userId: string, skipProcessing: boolean) {
  const userData = await fetchUserData(userId)
  
  if (skipProcessing) {
    // 즉시 반환하지만 이미 userData를 기다렸음
    return { skipped: true }
  }
  
  // 이 분기만 userData를 사용함
  return processUserData(userData)
}
```

**올바른 예 (필요할 때만 블로킹):**

```typescript
async function handleRequest(userId: string, skipProcessing: boolean) {
  if (skipProcessing) {
    // 기다리지 않고 즉시 반환
    return { skipped: true }
  }
  
  // 필요할 때만 가져옴
  const userData = await fetchUserData(userId)
  return processUserData(userData)
}
```

**다른 예 (조기 반환 최적화):**

```typescript
// 잘못된 예: 항상 permissions를 가져옴
async function updateResource(resourceId: string, userId: string) {
  const permissions = await fetchPermissions(userId)
  const resource = await getResource(resourceId)
  
  if (!resource) {
    return { error: 'Not found' }
  }
  
  if (!permissions.canEdit) {
    return { error: 'Forbidden' }
  }
  
  return await updateResourceData(resource, permissions)
}

// 올바른 예: 필요할 때만 가져옴
async function updateResource(resourceId: string, userId: string) {
  const resource = await getResource(resourceId)
  
  if (!resource) {
    return { error: 'Not found' }
  }
  
  const permissions = await fetchPermissions(userId)
  
  if (!permissions.canEdit) {
    return { error: 'Forbidden' }
  }
  
  return await updateResourceData(resource, permissions)
}
```

이 최적화는 건너뛰는 분기가 자주 실행되거나, 미루는 작업이 비쌀 때 특히 효과적이다.

`await getFlag()`가 저비용 동기 가드(`flag && someCondition`)와 결합된 경우는 [Check Cheap Conditions Before Async Flags](./async-cheap-condition-before-await.md)를 참고한다.
