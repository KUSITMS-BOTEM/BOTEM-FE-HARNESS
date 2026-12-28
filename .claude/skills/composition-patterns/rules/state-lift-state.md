---
title: 상태를 Provider 컴포넌트로 끌어올린다
impact: HIGH
impactDescription: 컴포넌트 경계 밖에서도 상태 공유 가능
tags: composition, state, context, providers
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/state-lift-state.md (MIT, © Vercel) -->

## 상태를 Provider 컴포넌트로 끌어올린다

상태 관리를 전용 provider 컴포넌트로 옮긴다. 이렇게 하면 메인 UI 바깥의 형제
컴포넌트가 prop drilling이나 어색한 ref 없이 상태에 접근하고 수정할 수 있다.

**잘못된 예 (상태가 컴포넌트 안에 갇혀 있음):**

```tsx
function ForwardMessageComposer() {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()

  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer />
    </Composer.Frame>
  )
}

// 문제: 이 버튼은 작성기 상태에 어떻게 접근할까?
function ForwardMessageDialog() {
  return (
    <Dialog>
      <ForwardMessageComposer />
      <MessagePreview /> {/* 작성기 상태가 필요하다 */}
      <DialogActions>
        <CancelButton />
        <ForwardButton /> {/* submit을 호출해야 한다 */}
      </DialogActions>
    </Dialog>
  )
}
```

**잘못된 예 (useEffect로 상태를 위로 동기화):**

```tsx
function ForwardMessageDialog() {
  const [input, setInput] = useState('')
  return (
    <Dialog>
      <ForwardMessageComposer onInputChange={setInput} />
      <MessagePreview input={input} />
    </Dialog>
  )
}

function ForwardMessageComposer({ onInputChange }) {
  const [state, setState] = useState(initialState)
  useEffect(() => {
    onInputChange(state.input) // 바뀔 때마다 동기화 😬
  }, [state.input])
}
```

**잘못된 예 (제출할 때 ref에서 상태를 읽음):**

```tsx
function ForwardMessageDialog() {
  const stateRef = useRef(null)
  return (
    <Dialog>
      <ForwardMessageComposer stateRef={stateRef} />
      <ForwardButton onPress={() => submit(stateRef.current)} />
    </Dialog>
  )
}
```

**올바른 예 (상태를 provider로 끌어올림):**

```tsx
function ForwardMessageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()
  const inputRef = useRef(null)

  return (
    <Composer.Provider
      state={state}
      actions={{ update: setState, submit: forwardMessage }}
      meta={{ inputRef }}
    >
      {children}
    </Composer.Provider>
  )
}

function ForwardMessageDialog() {
  return (
    <ForwardMessageProvider>
      <Dialog>
        <ForwardMessageComposer />
        <MessagePreview /> {/* 커스텀 컴포넌트가 state와 actions에 접근할 수 있다 */}
        <DialogActions>
          <CancelButton />
          <ForwardButton /> {/* 커스텀 컴포넌트가 state와 actions에 접근할 수 있다 */}
        </DialogActions>
      </Dialog>
    </ForwardMessageProvider>
  )
}

function ForwardButton() {
  const { actions } = use(Composer.Context)
  return <Button onPress={actions.submit}>Forward</Button>
}
```

ForwardButton은 Composer.Frame 바깥에 있지만 provider 안에 있으므로 submit
액션에 접근할 수 있다. 한 번만 쓰는 컴포넌트라도 UI 바깥에서 작성기의 state와
actions에 접근할 수 있다.

**핵심:** 공유 상태가 필요한 컴포넌트끼리 시각적으로 중첩될 필요는 없다. 같은
provider 안에 있기만 하면 된다.
