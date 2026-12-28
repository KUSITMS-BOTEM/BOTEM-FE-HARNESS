---
title: 사용자 의도에 따라 미리 로드한다
impact: MEDIUM
impactDescription: 체감 지연 시간 감소
tags: bundle, preload, user-intent, hover
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-preload.md (MIT, © Vercel) -->

## 사용자 의도에 따라 미리 로드한다

무거운 번들은 필요해지기 전에 미리 로드해 체감 지연 시간을 줄인다.

**예시 (hover/focus 시 미리 로드):**

```tsx
function EditorButton({ onClick }: { onClick: () => void }) {
  const preload = () => {
    if (typeof window !== 'undefined') {
      void import('./monaco-editor')
    }
  }

  return (
    <button
      onMouseEnter={preload}
      onFocus={preload}
      onClick={onClick}
    >
      Open Editor
    </button>
  )
}
```

**예시 (feature flag가 켜지면 미리 로드):**

```tsx
function FlagsProvider({ children, flags }: Props) {
  useEffect(() => {
    if (flags.editorEnabled && typeof window !== 'undefined') {
      void import('./monaco-editor').then(mod => mod.init())
    }
  }, [flags.editorEnabled])

  return <FlagsContext.Provider value={flags}>
    {children}
  </FlagsContext.Provider>
}
```

`typeof window !== 'undefined'` 검사는 미리 로드하는 모듈이 SSR용으로 번들되는 것을 막아 서버 번들 크기와 빌드 속도를 최적화한다.
