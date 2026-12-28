---
title: 원시 타입을 반환하는 단순 표현식은 useMemo로 감싸지 않기
impact: LOW-MEDIUM
impactDescription: 매 렌더마다 연산이 낭비된다
tags: rerender, useMemo, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-simple-expression-in-memo.md (MIT, © Vercel) -->

## 원시 타입을 반환하는 단순 표현식은 useMemo로 감싸지 않기

표현식이 단순하고(논리 또는 산술 연산자가 적음) 결과 타입이 원시 타입(boolean, number, string)이면 `useMemo`로 감싸지 않는다.
`useMemo`를 호출하고 훅 의존성을 비교하는 데 표현식 자체보다 많은 자원이 들 수 있다.

**잘못된 예:**

```tsx
function Header({ user, notifications }: Props) {
  const isLoading = useMemo(() => {
    return user.isLoading || notifications.isLoading
  }, [user.isLoading, notifications.isLoading])

  if (isLoading) return <Skeleton />
  // 마크업을 반환한다
}
```

**올바른 예:**

```tsx
function Header({ user, notifications }: Props) {
  const isLoading = user.isLoading || notifications.isLoading

  if (isLoading) return <Skeleton />
  // 마크업을 반환한다
}
```
