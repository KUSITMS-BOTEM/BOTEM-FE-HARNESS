---
title: 파생 상태는 렌더링 중에 계산하기
impact: MEDIUM
impactDescription: 중복 렌더와 상태 불일치를 방지한다
tags: rerender, derived-state, useEffect, state
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-derived-state-no-effect.md (MIT, © Vercel) -->

## 파생 상태는 렌더링 중에 계산하기

현재 props/state로 계산할 수 있는 값은 state에 저장하거나 Effect에서 갱신하지 않는다. 추가 렌더와 상태 불일치를 피하도록 렌더 중에 파생한다. prop 변경에 반응하기 위한 목적만으로 Effect에서 state를 설정하지 않는다. 대신 파생값이나 key를 이용한 리셋을 우선한다.

**잘못된 예 (중복된 state와 Effect):**

```tsx
function Form() {
  const [firstName, setFirstName] = useState('First')
  const [lastName, setLastName] = useState('Last')
  const [fullName, setFullName] = useState('')

  useEffect(() => {
    setFullName(firstName + ' ' + lastName)
  }, [firstName, lastName])

  return <p>{fullName}</p>
}
```

**올바른 예 (렌더 중에 파생한다):**

```tsx
function Form() {
  const [firstName, setFirstName] = useState('First')
  const [lastName, setLastName] = useState('Last')
  const fullName = firstName + ' ' + lastName

  return <p>{fullName}</p>
}
```

참고: [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
