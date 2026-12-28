---
title: 요청 데이터를 모듈 상태로 공유하지 않는다
impact: HIGH
impactDescription: 동시성 버그와 요청 데이터 유출 방지
tags: server, rsc, ssr, concurrency, security, state
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-no-shared-module-state.md (MIT, © Vercel) -->

## 요청 데이터를 모듈 상태로 공유하지 않는다

React Server Components와 SSR 중에 렌더되는 클라이언트 컴포넌트에서는 요청 범위 데이터를 공유하려고 가변 모듈 수준 변수를 쓰지 않는다. 서버 렌더는 같은 프로세스에서 동시에 실행될 수 있다. 한 렌더가 공유 모듈 상태에 쓰고 다른 렌더가 읽으면 race condition, 요청 간 오염, 그리고 한 사용자의 데이터가 다른 사용자의 응답에 나타나는 보안 버그가 생길 수 있다.

서버의 모듈 스코프는 요청 로컬 상태가 아니라 프로세스 전체의 공유 메모리로 취급한다.

**잘못된 예 (동시 렌더 간에 요청 데이터가 유출된다):**

```tsx
let currentUser: User | null = null

export default async function Page() {
  currentUser = await auth()
  return <Dashboard />
}

async function Dashboard() {
  return <div>{currentUser?.name}</div>
}
```

두 요청이 겹치면 요청 A가 `currentUser`를 설정한 뒤, 요청 A가 `Dashboard` 렌더를 마치기 전에 요청 B가 덮어쓸 수 있다.

**올바른 예 (요청 데이터를 렌더 트리 안에 둔다):**

```tsx
export default async function Page() {
  const user = await auth()
  return <Dashboard user={user} />
}

function Dashboard({ user }: { user: User | null }) {
  return <div>{user?.name}</div>
}
```

안전한 예외:

- 모듈 스코프에서 한 번 로드하는 불변 정적 자산이나 설정
- 요청 간 재사용을 의도해 설계하고 키를 올바르게 지정한 공유 캐시
- 요청별·사용자별 가변 데이터를 저장하지 않는 프로세스 전역 싱글턴

정적 자산과 설정은 [정적 I/O를 모듈 수준으로 끌어올린다](./server-hoist-static-io.md)를 참고한다.
