---
title: Render Props보다 Children 조합을 우선한다
impact: MEDIUM
impactDescription: 더 깔끔한 컴포지션, 더 나은 가독성
tags: composition, children, render-props
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/patterns-children-over-render-props.md (MIT, © Vercel) -->

## Render Props보다 Children을 우선한다

`renderX` props 대신 `children`으로 조합한다. children은 읽기 쉽고 자연스럽게
조합되며, 콜백 시그니처를 이해할 필요가 없다.

**잘못된 예 (render props):**

```tsx
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
}: {
  renderHeader?: () => React.ReactNode
  renderFooter?: () => React.ReactNode
  renderActions?: () => React.ReactNode
}) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {renderFooter ? renderFooter() : <DefaultFooter />}
      {renderActions?.()}
    </form>
  )
}

// 사용법이 어색하고 유연하지 않다
return (
  <Composer
    renderHeader={() => <CustomHeader />}
    renderFooter={() => (
      <>
        <Formatting />
        <Emojis />
      </>
    )}
    renderActions={() => <SubmitButton />}
  />
)
```

**올바른 예 (children을 쓰는 compound component):**

```tsx
function ComposerFrame({ children }: { children: React.ReactNode }) {
  return <form>{children}</form>
}

function ComposerFooter({ children }: { children: React.ReactNode }) {
  return <footer className='flex'>{children}</footer>
}

// 사용법이 유연하다
return (
  <Composer.Frame>
    <CustomHeader />
    <Composer.Input />
    <Composer.Footer>
      <Composer.Formatting />
      <Composer.Emojis />
      <SubmitButton />
    </Composer.Footer>
  </Composer.Frame>
)
```

**render props가 적절한 경우:**

```tsx
// 데이터를 되돌려 전달해야 할 때는 render props가 잘 맞는다
<List
  data={items}
  renderItem={({ item, index }) => <Item item={item} index={index} />}
/>
```

부모가 자식에게 데이터나 상태를 제공해야 하면 render props를 사용한다.
정적인 구조를 조합할 때는 children을 사용한다.
