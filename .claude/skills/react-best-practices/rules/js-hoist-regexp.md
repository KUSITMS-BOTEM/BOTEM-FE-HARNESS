---
title: RegExp 생성 호이스팅
impact: LOW-MEDIUM
impactDescription: 재생성 방지
tags: javascript, regexp, optimization, memoization
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-hoist-regexp.md (MIT, © Vercel) -->

## RegExp 생성 호이스팅

렌더링 안에서 RegExp를 생성하지 않는다. 모듈 스코프로 끌어올리거나 `useMemo()`로 메모이제이션한다.

**잘못된 예 (렌더링마다 새 RegExp):**

```tsx
function Highlighter({ text, query }: Props) {
  const regex = new RegExp(`(${query})`, 'gi')
  const parts = text.split(regex)
  return <>{parts.map((part, i) => ...)}</>
}
```

**올바른 예 (메모이제이션 또는 호이스팅):**

```tsx
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Highlighter({ text, query }: Props) {
  const regex = useMemo(
    () => new RegExp(`(${escapeRegex(query)})`, 'gi'),
    [query]
  )
  const parts = text.split(regex)
  return <>{parts.map((part, i) => ...)}</>
}
```

**주의 (전역 정규식은 가변 상태를 가진다):**

전역 정규식(`/g`)은 가변 `lastIndex` 상태를 가진다:

```typescript
const regex = /foo/g
regex.test('foo')  // true, lastIndex = 3
regex.test('foo')  // false, lastIndex = 0
```
