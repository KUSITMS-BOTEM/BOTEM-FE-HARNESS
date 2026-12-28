---
title: 컴포넌트 컴포지션으로 데이터 병렬 조회
impact: CRITICAL
impactDescription: 서버 측 워터폴 제거
tags: server, rsc, parallel-fetching, composition
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-parallel-fetching.md (MIT, © Vercel) -->

## 컴포넌트 컴포지션으로 데이터 병렬 조회

React Server Components는 트리 안에서 순차적으로 실행된다. 컴포지션으로 재구성해 데이터 조회를 병렬화한다.

**잘못된 예 (Sidebar가 Page의 조회가 끝나기를 기다린다):**

```tsx
export default async function Page() {
  const header = await fetchHeader()
  return (
    <div>
      <div>{header}</div>
      <Sidebar />
    </div>
  )
}

async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav>{items.map(renderItem)}</nav>
}
```

**올바른 예 (둘 다 동시에 조회한다):**

```tsx
async function Header() {
  const data = await fetchHeader()
  return <div>{data}</div>
}

async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav>{items.map(renderItem)}</nav>
}

export default function Page() {
  return (
    <div>
      <Header />
      <Sidebar />
    </div>
  )
}
```

**children prop을 쓰는 대안:**

```tsx
async function Header() {
  const data = await fetchHeader()
  return <div>{data}</div>
}

async function Sidebar() {
  const items = await fetchSidebarItems()
  return <nav>{items.map(renderItem)}</nav>
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <div>
      <Header />
      {children}
    </div>
  )
}

export default function Page() {
  return (
    <Layout>
      <Sidebar />
    </Layout>
  )
}
```
