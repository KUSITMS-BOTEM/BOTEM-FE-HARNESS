---
title: RSC 경계의 직렬화를 최소화한다
impact: HIGH
impactDescription: 데이터 전송량 감소
tags: server, rsc, serialization, props
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-serialization.md (MIT, © Vercel) -->

## RSC 경계의 직렬화를 최소화한다

React Server/Client 경계는 모든 객체 속성을 문자열로 직렬화해 HTML 응답과 이후의 RSC 요청에 포함한다. 이 직렬화 데이터는 페이지 무게와 로드 시간에 직접 영향을 주므로 **크기가 매우 중요하다**. 클라이언트가 실제로 사용하는 필드만 전달한다.

**잘못된 예 (필드 50개를 모두 직렬화한다):**

```tsx
async function Page() {
  const user = await fetchUser()  // 필드 50개
  return <Profile user={user} />
}

'use client'
function Profile({ user }: { user: User }) {
  return <div>{user.name}</div>  // 필드 1개 사용
}
```

**올바른 예 (필드 1개만 직렬화한다):**

```tsx
async function Page() {
  const user = await fetchUser()
  return <Profile name={user.name} />
}

'use client'
function Profile({ name }: { name: string }) {
  return <div>{name}</div>
}
```
