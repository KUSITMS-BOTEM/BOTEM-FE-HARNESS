---

title: 메모이즈한 컴포넌트의 비원시 기본 매개변수 값을 상수로 추출하기
impact: MEDIUM
impactDescription: 기본값에 상수를 사용해 메모이제이션을 복원한다
tags: rerender, memo, optimization

---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-memo-with-default-value.md (MIT, © Vercel) -->

## 메모이즈한 컴포넌트의 비원시 기본 매개변수 값을 상수로 추출하기

메모이즈한 컴포넌트에 배열, 함수, 객체 같은 비원시 선택적 매개변수의 기본값이 있으면, 해당 매개변수 없이 컴포넌트를 호출할 때 메모이제이션이 깨진다. 리렌더할 때마다 새 값 인스턴스가 생성되고, 이 인스턴스는 `memo()`의 엄격한 동등 비교를 통과하지 못하기 때문이다.

이 문제를 해결하려면 기본값을 상수로 추출한다.

**잘못된 예 (`onClick`이 리렌더마다 다른 값을 가진다):**

```tsx
const UserAvatar = memo(function UserAvatar({ onClick = () => {} }: { onClick?: () => void }) {
  // ...
})

// 선택적 onClick 없이 사용한다
<UserAvatar />
```

**올바른 예 (안정적인 기본값):**

```tsx
const NOOP = () => {};

const UserAvatar = memo(function UserAvatar({ onClick = NOOP }: { onClick?: () => void }) {
  // ...
})

// 선택적 onClick 없이 사용한다
<UserAvatar />
```
