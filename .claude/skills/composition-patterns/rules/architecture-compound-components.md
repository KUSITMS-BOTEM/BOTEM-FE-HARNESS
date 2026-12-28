---
title: Compound Component를 사용한다
impact: HIGH
impactDescription: prop drilling 없는 유연한 컴포지션
tags: composition, compound-components, architecture
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/architecture-compound-components.md (MIT, © Vercel) -->

## Compound Component를 사용한다

복잡한 컴포넌트는 공유 context를 가진 compound component로 구성한다. 각 하위
컴포넌트는 props가 아니라 context로 공유 상태에 접근한다. 사용하는 쪽은 필요한
조각을 조합한다.

**잘못된 예 (render props를 쓰는 거대 컴포넌트):**

```tsx
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
  showAttachments,
  showFormatting,
  showEmojis,
}: Props) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {showAttachments && <Attachments />}
      {renderFooter ? (
        renderFooter()
      ) : (
        <Footer>
          {showFormatting && <Formatting />}
          {showEmojis && <Emojis />}
          {renderActions?.()}
        </Footer>
      )}
    </form>
  )
}
```

**올바른 예 (공유 context를 가진 compound component):**

```tsx
const ComposerContext = createContext<ComposerContextValue | null>(null)

function ComposerProvider({ children, state, actions, meta }: ProviderProps) {
  return (
    <ComposerContext value={{ state, actions, meta }}>
      {children}
    </ComposerContext>
  )
}

function ComposerFrame({ children }: { children: React.ReactNode }) {
  return <form>{children}</form>
}

function ComposerInput() {
  const {
    state,
    actions: { update },
    meta: { inputRef },
  } = use(ComposerContext)
  return (
    <TextInput
      ref={inputRef}
      value={state.input}
      onChangeText={(text) => update((s) => ({ ...s, input: text }))}
    />
  )
}

function ComposerSubmit() {
  const {
    actions: { submit },
  } = use(ComposerContext)
  return <Button onPress={submit}>Send</Button>
}

// compound component로 export
const Composer = {
  Provider: ComposerProvider,
  Frame: ComposerFrame,
  Input: ComposerInput,
  Submit: ComposerSubmit,
  Header: ComposerHeader,
  Footer: ComposerFooter,
  Attachments: ComposerAttachments,
  Formatting: ComposerFormatting,
  Emojis: ComposerEmojis,
}
```

**사용:**

```tsx
<Composer.Provider state={state} actions={actions} meta={meta}>
  <Composer.Frame>
    <Composer.Header />
    <Composer.Input />
    <Composer.Footer>
      <Composer.Formatting />
      <Composer.Submit />
    </Composer.Footer>
  </Composer.Frame>
</Composer.Provider>
```

사용하는 쪽은 필요한 것만 명시적으로 조합한다. 숨은 조건문이 없다. 또한 state, actions, meta를 부모 provider가 의존성으로 주입하므로 같은 컴포넌트 구조를 여러 곳에서 사용할 수 있다.
