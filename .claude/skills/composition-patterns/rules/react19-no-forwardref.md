---
title: React 19 API 변경 사항
impact: MEDIUM
impactDescription: 더 깔끔한 컴포넌트 정의와 context 사용
tags: react19, refs, context, hooks
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/react19-no-forwardref.md (MIT, © Vercel) -->

## React 19 API 변경 사항

> **⚠️ React 19+ 전용.** React 18 이하를 사용하면 건너뛴다.

React 19에서는 `ref`가 일반 prop이 되었고(`forwardRef` 래퍼가 필요 없다), `use()`가 `useContext()`를 대체한다.

**잘못된 예 (React 19에서 forwardRef 사용):**

```tsx
const ComposerInput = forwardRef<TextInput, Props>((props, ref) => {
  return <TextInput ref={ref} {...props} />
})
```

**올바른 예 (ref를 일반 prop으로 사용):**

```tsx
function ComposerInput({ ref, ...props }: Props & { ref?: React.Ref<TextInput> }) {
  return <TextInput ref={ref} {...props} />
}
```

**잘못된 예 (React 19에서 useContext 사용):**

```tsx
const value = useContext(MyContext)
```

**올바른 예 (useContext 대신 use 사용):**

```tsx
const value = use(MyContext)
```

`use()`는 `useContext()`와 달리 조건부로 호출할 수도 있다.
