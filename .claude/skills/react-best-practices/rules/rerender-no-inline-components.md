---
title: 컴포넌트 안에서 컴포넌트를 정의하지 않기
impact: HIGH
impactDescription: 매 렌더마다의 리마운트를 방지한다
tags: rerender, components, remount, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-no-inline-components.md (MIT, © Vercel) -->

## 컴포넌트 안에서 컴포넌트를 정의하지 않기

**영향도: HIGH (매 렌더마다의 리마운트를 방지한다)**

컴포넌트 안에서 다른 컴포넌트를 정의하면 렌더할 때마다 새로운 컴포넌트 타입이 생성된다. React는 매번 다른 컴포넌트로 인식해 완전히 리마운트하며, 모든 state와 DOM을 파괴한다.

개발자가 이렇게 하는 흔한 이유는 props를 전달하지 않고 부모 변수에 접근하기 위해서다. 항상 props로 전달한다.

**잘못된 예 (매 렌더마다 리마운트한다):**

```tsx
function UserProfile({ user, theme }) {
  // `theme`에 접근하려고 내부에 정의 - 나쁨
  const Avatar = () => (
    <img
      src={user.avatarUrl}
      className={theme === 'dark' ? 'avatar-dark' : 'avatar-light'}
    />
  )

  // `user`에 접근하려고 내부에 정의 - 나쁨
  const Stats = () => (
    <div>
      <span>{user.followers} followers</span>
      <span>{user.posts} posts</span>
    </div>
  )

  return (
    <div>
      <Avatar />
      <Stats />
    </div>
  )
}
```

`UserProfile`이 렌더할 때마다 `Avatar`와 `Stats`는 새로운 컴포넌트 타입이 된다. React는 이전 인스턴스를 언마운트하고 새 인스턴스를 마운트하므로, 내부 state를 잃고 Effect가 다시 실행되며 DOM 노드가 다시 생성된다.

**올바른 예 (props로 전달한다):**

```tsx
function Avatar({ src, theme }: { src: string; theme: string }) {
  return (
    <img
      src={src}
      className={theme === 'dark' ? 'avatar-dark' : 'avatar-light'}
    />
  )
}

function Stats({ followers, posts }: { followers: number; posts: number }) {
  return (
    <div>
      <span>{followers} followers</span>
      <span>{posts} posts</span>
    </div>
  )
}

function UserProfile({ user, theme }) {
  return (
    <div>
      <Avatar src={user.avatarUrl} theme={theme} />
      <Stats followers={user.followers} posts={user.posts} />
    </div>
  )
}
```

**이 버그의 증상:**
- 키를 입력할 때마다 입력 필드가 포커스를 잃는다
- 애니메이션이 예기치 않게 다시 시작된다
- 부모가 렌더할 때마다 `useEffect`의 cleanup/setup이 실행된다
- 컴포넌트 내부의 스크롤 위치가 초기화된다
