---
title: 반복되는 함수 호출 캐싱
impact: MEDIUM
impactDescription: 중복 계산 방지
tags: javascript, cache, memoization, performance
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-cache-function-results.md (MIT, © Vercel) -->

## 반복되는 함수 호출 캐싱

렌더링 중 같은 함수가 같은 입력으로 반복 호출되면 모듈 수준 Map으로 결과를 캐싱한다.

**잘못된 예 (중복 계산):**

```typescript
function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <div>
      {projects.map(project => {
        // 같은 프로젝트 이름에 대해 slugify()가 100번 넘게 호출된다
        const slug = slugify(project.name)
        
        return <ProjectCard key={project.id} slug={slug} />
      })}
    </div>
  )
}
```

**올바른 예 (결과 캐싱):**

```typescript
// 모듈 수준 캐시
const slugifyCache = new Map<string, string>()

function cachedSlugify(text: string): string {
  if (slugifyCache.has(text)) {
    return slugifyCache.get(text)!
  }
  const result = slugify(text)
  slugifyCache.set(text, result)
  return result
}

function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <div>
      {projects.map(project => {
        // 고유한 프로젝트 이름마다 한 번만 계산된다
        const slug = cachedSlugify(project.name)
        
        return <ProjectCard key={project.id} slug={slug} />
      })}
    </div>
  )
}
```

**단일 값 함수를 위한 더 간단한 패턴:**

```typescript
let isLoggedInCache: boolean | null = null

function isLoggedIn(): boolean {
  if (isLoggedInCache !== null) {
    return isLoggedInCache
  }
  
  isLoggedInCache = document.cookie.includes('auth=')
  return isLoggedInCache
}

// 인증 상태가 바뀌면 캐시를 비운다
function onAuthChange() {
  isLoggedInCache = null
}
```

훅이 아닌 Map을 사용하면 React 컴포넌트뿐 아니라 유틸리티, 이벤트 핸들러 등 어디서나 동작한다.

참고: [How we made the Vercel Dashboard twice as fast](https://vercel.com/blog/how-we-made-the-vercel-dashboard-twice-as-fast)
