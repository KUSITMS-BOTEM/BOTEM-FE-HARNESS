---
title: API 라우트의 워터폴 체인을 방지한다
impact: CRITICAL
impactDescription: 2-10× 개선
tags: api-routes, server-actions, waterfalls, parallelization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/async-api-routes.md (MIT, © Vercel) -->

## API 라우트의 워터폴 체인을 방지한다

API 라우트와 Server Actions에서는 아직 await하지 않더라도 독립적인 작업을 즉시 시작한다.

**잘못된 예 (config는 auth를 기다리고, data는 둘 다 기다림):**

```typescript
export async function GET(request: Request) {
  const session = await auth()
  const config = await fetchConfig()
  const data = await fetchData(session.user.id)
  return Response.json({ data, config })
}
```

**올바른 예 (auth와 config를 즉시 시작):**

```typescript
export async function GET(request: Request) {
  const sessionPromise = auth()
  const configPromise = fetchConfig()
  const session = await sessionPromise
  const [config, data] = await Promise.all([
    configPromise,
    fetchData(session.user.id)
  ])
  return Response.json({ data, config })
}
```

의존 관계가 더 복잡한 작업에는 `better-all`을 사용해 병렬성을 자동으로 극대화한다(Dependency-Based Parallelization 참고).
