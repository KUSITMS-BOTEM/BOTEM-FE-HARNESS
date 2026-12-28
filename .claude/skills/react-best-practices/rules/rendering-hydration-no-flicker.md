---
title: 깜빡임 없이 하이드레이션 불일치를 방지한다
impact: MEDIUM
impactDescription: 화면 깜빡임과 하이드레이션 에러 방지
tags: rendering, ssr, hydration, localStorage, flicker
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rendering-hydration-no-flicker.md (MIT, © Vercel) -->

## 깜빡임 없이 하이드레이션 불일치를 방지한다

클라이언트 저장소(localStorage, 쿠키)에 의존하는 콘텐츠를 렌더링할 때는, React가 하이드레이션하기 전에 DOM을 갱신하는 동기 스크립트를 주입해 SSR 깨짐과 하이드레이션 후 깜빡임을 모두 피한다.

**잘못된 예 (SSR이 깨짐):**

```tsx
function ThemeWrapper({ children }: { children: ReactNode }) {
  // 서버에는 localStorage가 없음 - 에러 발생
  const theme = localStorage.getItem('theme') || 'light'
  
  return (
    <div className={theme}>
      {children}
    </div>
  )
}
```

`localStorage`가 undefined이므로 서버 사이드 렌더링이 실패한다.

**잘못된 예 (화면 깜빡임):**

```tsx
function ThemeWrapper({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState('light')
  
  useEffect(() => {
    // 하이드레이션 후에 실행됨 - 눈에 띄는 깜빡임 발생
    const stored = localStorage.getItem('theme')
    if (stored) {
      setTheme(stored)
    }
  }, [])
  
  return (
    <div className={theme}>
      {children}
    </div>
  )
}
```

컴포넌트가 먼저 기본값(`light`)으로 렌더링된 뒤 하이드레이션 후 갱신되어, 잘못된 콘텐츠가 눈에 띄게 깜빡인다.

**올바른 예 (깜빡임 없음, 하이드레이션 불일치 없음):**

```tsx
function ThemeWrapper({ children }: { children: ReactNode }) {
  return (
    <>
      <div id="theme-wrapper">
        {children}
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              try {
                var theme = localStorage.getItem('theme') || 'light';
                var el = document.getElementById('theme-wrapper');
                if (el) el.className = theme;
              } catch (e) {}
            })();
          `,
        }}
      />
    </>
  )
}
```

인라인 스크립트는 요소를 보여주기 전에 동기적으로 실행되어 DOM이 이미 올바른 값을 갖도록 보장한다. 깜빡임도 하이드레이션 불일치도 없다.

이 패턴은 테마 토글, 사용자 설정, 인증 상태, 그리고 기본값이 깜빡이지 않고 즉시 렌더링되어야 하는 모든 클라이언트 전용 데이터에 특히 유용하다.
