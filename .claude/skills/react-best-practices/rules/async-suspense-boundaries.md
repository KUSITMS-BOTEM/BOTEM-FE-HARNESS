---
title: 전략적인 Suspense 경계
impact: HIGH
impactDescription: 더 빠른 초기 페인트
tags: async, suspense, streaming, layout-shift
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/async-suspense-boundaries.md (MIT, © Vercel) -->

## 전략적인 Suspense 경계

async 컴포넌트에서 JSX를 반환하기 전에 데이터를 await하는 대신, Suspense 경계를 사용해 데이터가 로드되는 동안 래퍼 UI를 더 빨리 보여준다.

**잘못된 예 (래퍼가 데이터 조회에 블로킹됨):**

```tsx
async function Page() {
  const data = await fetchData() // 페이지 전체를 블로킹
  
  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <div>
        <DataDisplay data={data} />
      </div>
      <div>Footer</div>
    </div>
  )
}
```

가운데 섹션만 데이터가 필요한데도 전체 레이아웃이 데이터를 기다린다.

**올바른 예 (래퍼는 즉시 표시되고 데이터는 스트리밍됨):**

```tsx
function Page() {
  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <div>
        <Suspense fallback={<Skeleton />}>
          <DataDisplay />
        </Suspense>
      </div>
      <div>Footer</div>
    </div>
  )
}

async function DataDisplay() {
  const data = await fetchData() // 이 컴포넌트만 블로킹
  return <div>{data.content}</div>
}
```

Sidebar, Header, Footer는 즉시 렌더링된다. DataDisplay만 데이터를 기다린다.

**대안 (컴포넌트 간 promise 공유):**

```tsx
function Page() {
  // fetch를 즉시 시작하되 await하지 않음
  const dataPromise = fetchData()
  
  return (
    <div>
      <div>Sidebar</div>
      <div>Header</div>
      <Suspense fallback={<Skeleton />}>
        <DataDisplay dataPromise={dataPromise} />
        <DataSummary dataPromise={dataPromise} />
      </Suspense>
      <div>Footer</div>
    </div>
  )
}

function DataDisplay({ dataPromise }: { dataPromise: Promise<Data> }) {
  const data = use(dataPromise) // promise를 언랩
  return <div>{data.content}</div>
}

function DataSummary({ dataPromise }: { dataPromise: Promise<Data> }) {
  const data = use(dataPromise) // 같은 promise를 재사용
  return <div>{data.summary}</div>
}
```

두 컴포넌트가 같은 promise를 공유하므로 fetch는 한 번만 발생한다. 레이아웃은 즉시 렌더링되고 두 컴포넌트는 함께 기다린다.

**이 패턴을 사용하지 않아야 할 때:**

- 레이아웃 결정에 필요한 핵심 데이터(배치에 영향)
- 첫 화면(above the fold)의 SEO 핵심 콘텐츠
- suspense 오버헤드를 들일 가치가 없는 작고 빠른 쿼리
- 레이아웃 시프트(로딩 → 콘텐츠 전환 시 튐)를 피하고 싶을 때

**트레이드오프:** 더 빠른 초기 페인트 vs 발생 가능한 레이아웃 시프트. UX 우선순위에 따라 선택한다.
