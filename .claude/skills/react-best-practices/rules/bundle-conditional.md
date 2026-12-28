---
title: 조건부 모듈 로딩
impact: HIGH
impactDescription: 큰 데이터를 필요할 때만 로드
tags: bundle, conditional-loading, lazy-loading
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/bundle-conditional.md (MIT, © Vercel) -->

## 조건부 모듈 로딩

큰 데이터나 모듈은 기능이 활성화될 때만 로드한다.

**예시 (애니메이션 프레임 지연 로드):**

```tsx
function AnimationPlayer({ enabled, setEnabled }: { enabled: boolean; setEnabled: React.Dispatch<React.SetStateAction<boolean>> }) {
  const [frames, setFrames] = useState<Frame[] | null>(null)

  useEffect(() => {
    if (enabled && !frames && typeof window !== 'undefined') {
      import('./animation-frames.js')
        .then(mod => setFrames(mod.frames))
        .catch(() => setEnabled(false))
    }
  }, [enabled, frames, setEnabled])

  if (!frames) return <Skeleton />
  return <Canvas frames={frames} />
}
```

`typeof window !== 'undefined'` 검사는 이 모듈이 SSR용으로 번들되는 것을 막아 서버 번들 크기와 빌드 속도를 최적화한다.
