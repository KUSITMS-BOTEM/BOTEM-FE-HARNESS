---
title: 의존성 주입을 위한 범용 Context 인터페이스를 정의한다
impact: HIGH
impactDescription: 사용 사례마다 상태를 의존성으로 주입 가능
tags: composition, context, state, typescript, dependency-injection
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/state-context-interface.md (MIT, © Vercel) -->

## 의존성 주입을 위한 범용 Context 인터페이스를 정의한다

컴포넌트 context를 위해 `state`, `actions`, `meta` 세 부분으로 된 **범용
인터페이스**를 정의한다. 이 인터페이스는 어떤 provider든 구현할 수 있는 계약이며,
같은 UI 컴포넌트가 완전히 다른 상태 구현과 함께 동작할 수 있게 한다.

**핵심 원칙:** 상태는 끌어올리고, 내부는 조합하고, 상태는 주입 가능하게
만든다.

**잘못된 예 (UI가 특정 상태 구현에 결합됨):**

```tsx
function ComposerInput() {
  // 특정 훅에 강하게 결합된다
  const { input, setInput } = useChannelComposerState()
  return <TextInput value={input} onChangeText={setInput} />
}
```

**올바른 예 (범용 인터페이스로 의존성 주입 가능):**

```tsx
// 어떤 provider든 구현할 수 있는 범용 인터페이스를 정의한다
interface ComposerState {
  input: string
  attachments: Attachment[]
  isSubmitting: boolean
}

interface ComposerActions {
  update: (updater: (state: ComposerState) => ComposerState) => void
  submit: () => void
}

interface ComposerMeta {
  inputRef: React.RefObject<TextInput>
}

interface ComposerContextValue {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
}

const ComposerContext = createContext<ComposerContextValue | null>(null)
```

**UI 컴포넌트는 구현이 아니라 인터페이스를 사용한다:**

```tsx
function ComposerInput() {
  const {
    state,
    actions: { update },
    meta,
  } = use(ComposerContext)

  // 이 컴포넌트는 인터페이스를 구현한 어떤 provider와도 동작한다
  return (
    <TextInput
      ref={meta.inputRef}
      value={state.input}
      onChangeText={(text) => update((s) => ({ ...s, input: text }))}
    />
  )
}
```

**서로 다른 provider가 같은 인터페이스를 구현한다:**

```tsx
// Provider A: 일시적인 폼을 위한 로컬 상태
function ForwardMessageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initialState)
  const inputRef = useRef(null)
  const submit = useForwardMessage()

  return (
    <ComposerContext
      value={{
        state,
        actions: { update: setState, submit },
        meta: { inputRef },
      }}
    >
      {children}
    </ComposerContext>
  )
}

// Provider B: 채널을 위한 전역 동기화 상태
function ChannelProvider({ channelId, children }: Props) {
  const { state, update, submit } = useGlobalChannel(channelId)
  const inputRef = useRef(null)

  return (
    <ComposerContext
      value={{
        state,
        actions: { update, submit },
        meta: { inputRef },
      }}
    >
      {children}
    </ComposerContext>
  )
}
```

**같은 조합 UI가 둘 다와 동작한다:**

```tsx
// ForwardMessageProvider와 동작 (로컬 상태)
<ForwardMessageProvider>
  <Composer.Frame>
    <Composer.Input />
    <Composer.Submit />
  </Composer.Frame>
</ForwardMessageProvider>

// ChannelProvider와 동작 (전역 동기화 상태)
<ChannelProvider channelId="abc">
  <Composer.Frame>
    <Composer.Input />
    <Composer.Submit />
  </Composer.Frame>
</ChannelProvider>
```

**컴포넌트 바깥의 커스텀 UI도 state와 actions에 접근할 수 있다:**

중요한 것은 시각적 중첩이 아니라 provider 경계다. 공유 상태가 필요한 컴포넌트가
`Composer.Frame` 안에 있을 필요는 없다. provider 안에만 있으면 된다.

```tsx
function ForwardMessageDialog() {
  return (
    <ForwardMessageProvider>
      <Dialog>
        {/* 작성기 UI */}
        <Composer.Frame>
          <Composer.Input placeholder="Add a message, if you'd like." />
          <Composer.Footer>
            <Composer.Formatting />
            <Composer.Emojis />
          </Composer.Footer>
        </Composer.Frame>

        {/* 작성기 바깥이지만 provider 안에 있는 커스텀 UI */}
        <MessagePreview />

        {/* 다이얼로그 하단의 액션 */}
        <DialogActions>
          <CancelButton />
          <ForwardButton />
        </DialogActions>
      </Dialog>
    </ForwardMessageProvider>
  )
}

// 이 버튼은 Composer.Frame 바깥에 있지만 context를 통해 submit할 수 있다!
function ForwardButton() {
  const {
    actions: { submit },
  } = use(ComposerContext)
  return <Button onPress={submit}>Forward</Button>
}

// 이 미리보기는 Composer.Frame 바깥에 있지만 작성기의 상태를 읽을 수 있다!
function MessagePreview() {
  const { state } = use(ComposerContext)
  return <Preview message={state.input} attachments={state.attachments} />
}
```

`ForwardButton`과 `MessagePreview`는 시각적으로 작성기 상자 안에 있지 않지만
작성기의 state와 actions에 접근할 수 있다. 이것이 상태를 provider로 끌어올리는
힘이다.

UI는 조합해서 쓰는 재사용 조각이다. 상태는 provider가 의존성으로 주입한다.
provider를 바꾸고 UI는 그대로 둔다.
