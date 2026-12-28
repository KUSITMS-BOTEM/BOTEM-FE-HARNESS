---
title: React.cache()로 요청 단위 중복 제거
impact: MEDIUM
impactDescription: 요청 내 중복 제거
tags: server, cache, react-cache, deduplication
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-cache-react.md (MIT, © Vercel) -->

## React.cache()로 요청 단위 중복 제거

서버 측 요청 중복 제거에는 `React.cache()`를 사용한다. 인증과 데이터베이스 쿼리에서 효과가 가장 크다.

**사용법:**

```typescript
import { cache } from 'react'

export const getCurrentUser = cache(async () => {
  const session = await auth()
  if (!session?.user?.id) return null
  return await db.user.findUnique({
    where: { id: session.user.id }
  })
})
```

하나의 요청 안에서는 `getCurrentUser()`를 여러 번 호출해도 쿼리가 한 번만 실행된다.

**인라인 객체를 인자로 넘기지 않는다:**

`React.cache()`는 얕은 동등성(`Object.is`)으로 캐시 적중을 판단한다. 인라인 객체는 호출할 때마다 새 참조를 만들어 캐시 적중을 막는다.

**잘못된 예 (항상 캐시 미스):**

```typescript
const getUser = cache(async (params: { uid: number }) => {
  return await db.user.findUnique({ where: { id: params.uid } })
})

// 호출마다 새 객체가 생성되어 캐시에 적중하지 않는다
getUser({ uid: 1 })
getUser({ uid: 1 })  // 캐시 미스, 쿼리를 다시 실행한다
```

**올바른 예 (캐시 적중):**

```typescript
const getUser = cache(async (uid: number) => {
  return await db.user.findUnique({ where: { id: uid } })
})

// 원시값 인자는 값 동등성을 사용한다
getUser(1)
getUser(1)  // 캐시 적중, 캐시된 결과를 반환한다
```

객체를 꼭 넘겨야 한다면 같은 참조를 넘긴다.

```typescript
const params = { uid: 1 }
getUser(params)  // 쿼리 실행
getUser(params)  // 캐시 적중 (같은 참조)
```

**Next.js 관련 참고:**

Next.js에서는 `fetch` API에 요청 메모이제이션이 자동으로 확장 적용된다. URL과 옵션이 같은 요청은 하나의 요청 안에서 자동으로 중복 제거되므로 `fetch` 호출에는 `React.cache()`가 필요 없다. 하지만 다른 비동기 작업에는 `React.cache()`가 여전히 필수다.

- 데이터베이스 쿼리(Prisma, Drizzle 등)
- 무거운 연산
- 인증 확인
- 파일 시스템 작업
- fetch가 아닌 모든 비동기 작업

컴포넌트 트리 전반에서 이런 작업의 중복을 제거할 때 `React.cache()`를 사용한다.

참고: [React.cache 문서](https://react.dev/reference/react/cache)
