---
title: 상태 관리를 UI에서 분리한다
impact: MEDIUM
impactDescription: UI를 바꾸지 않고 상태 구현 교체 가능
tags: composition, state, architecture
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/state-decouple-implementation.md (MIT, © Vercel) -->

## 상태 관리를 UI에서 분리한다

상태를 어떻게 관리하는지는 provider 컴포넌트만 알아야 한다. UI 컴포넌트는 context
인터페이스를 사용할 뿐, 상태가 useState, Zustand, 서버 동기화 중 어디에서
오는지 알지 못한다.

**잘못된 예 (UI가 상태 구현에 결합됨):**

```tsx
function ChannelComposer({ channelId }: { channelId: string }) {
  // UI 컴포넌트가 전역 상태 구현을 알고 있다
  const state = useGlobalChannelState(channelId)
  const { submit, updateInput } = useChannelSync(channelId)

  return (
    <Composer.Frame>
      <Composer.Input
        value={state.input}
        onChange={(text) => sync.updateInput(text)}
      />
      <Composer.Submit onPress={() => sync.submit()} />
    </Composer.Frame>
  )
}
```

**올바른 예 (상태 관리를 provider에 격리):**

```tsx
// Provider가 상태 관리의 모든 세부 사항을 처리한다
function ChannelProvider({
  channelId,
  children,
}: {
  channelId: string
  children: React.ReactNode
}) {
  const { state, update, submit } = useGlobalChannel(channelId)
  const inputRef = useRef(null)

  return (
    <Composer.Provider
      state={state}
      actions={{ update, submit }}
      meta={{ inputRef }}
    >
      {children}
    </Composer.Provider>
  )
}

// UI 컴포넌트는 context 인터페이스만 안다
function ChannelComposer() {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <Composer.Footer>
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// 사용
function Channel({ channelId }: { channelId: string }) {
  return (
    <ChannelProvider channelId={channelId}>
      <ChannelComposer />
    </ChannelProvider>
  )
}
```

**다른 provider, 같은 UI:**

```tsx
// 일시적인 폼을 위한 로컬 상태
function ForwardMessageProvider({ children }) {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()

  return (
    <Composer.Provider
      state={state}
      actions={{ update: setState, submit: forwardMessage }}
    >
      {children}
    </Composer.Provider>
  )
}

// 채널을 위한 전역 동기화 상태
function ChannelProvider({ channelId, children }) {
  const { state, update, submit } = useGlobalChannel(channelId)

  return (
    <Composer.Provider state={state} actions={{ update, submit }}>
      {children}
    </Composer.Provider>
  )
}
```

같은 `Composer.Input` 컴포넌트는 구현이 아니라 context 인터페이스에만 의존하므로
두 provider 모두와 동작한다.
