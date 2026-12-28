---
title: 메모이즈한 컴포넌트로 추출하기
impact: MEDIUM
impactDescription: 조기 반환을 가능하게 한다
tags: rerender, memo, useMemo, optimization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-memo.md (MIT, © Vercel) -->

## 메모이즈한 컴포넌트로 추출하기

비용이 큰 작업을 메모이즈한 컴포넌트로 추출해 연산 전에 조기 반환할 수 있게 한다.

**잘못된 예 (로딩 중에도 avatar를 계산한다):**

```tsx
function Profile({ user, loading }: Props) {
  const avatar = useMemo(() => {
    const id = computeAvatarId(user)
    return <Avatar id={id} />
  }, [user])

  if (loading) return <Skeleton />
  return <div>{avatar}</div>
}
```

**올바른 예 (로딩 중에는 연산을 건너뛴다):**

```tsx
const UserAvatar = memo(function UserAvatar({ user }: { user: User }) {
  const id = useMemo(() => computeAvatarId(user), [user])
  return <Avatar id={id} />
})

function Profile({ user, loading }: Props) {
  if (loading) return <Skeleton />
  return (
    <div>
      <UserAvatar user={user} />
    </div>
  )
}
```

**참고:** 프로젝트에 [React Compiler](https://react.dev/learn/react-compiler)가 활성화되어 있으면 `memo()`와 `useMemo()`를 이용한 수동 메모이제이션은 필요 없다. 컴파일러가 리렌더를 자동으로 최적화한다.
