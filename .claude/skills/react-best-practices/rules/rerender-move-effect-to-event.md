---
title: 상호작용 로직은 이벤트 핸들러에 두기
impact: MEDIUM
impactDescription: Effect 재실행과 중복 부수 효과를 방지한다
tags: rerender, useEffect, events, side-effects, dependencies
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-move-effect-to-event.md (MIT, © Vercel) -->

## 상호작용 로직은 이벤트 핸들러에 두기

부수 효과가 특정 사용자 동작(제출, 클릭, 드래그)에 의해 발생한다면 해당 이벤트 핸들러에서 실행한다. 동작을 state + Effect로 모델링하지 않는다. 관련 없는 변경에도 Effect가 재실행되고 동작이 중복될 수 있다.

**잘못된 예 (이벤트를 state + Effect로 모델링한다):**

```tsx
function Form() {
  const [submitted, setSubmitted] = useState(false)
  const theme = useContext(ThemeContext)

  useEffect(() => {
    if (submitted) {
      post('/api/register')
      showToast('Registered', theme)
    }
  }, [submitted, theme])

  return <button onClick={() => setSubmitted(true)}>Submit</button>
}
```

**올바른 예 (핸들러에서 처리한다):**

```tsx
function Form() {
  const theme = useContext(ThemeContext)

  function handleSubmit() {
    post('/api/register')
    showToast('Registered', theme)
  }

  return <button onClick={handleSubmit}>Submit</button>
}
```

참고: [Should this code move to an event handler?](https://react.dev/learn/removing-effect-dependencies#should-this-code-move-to-an-event-handler)
