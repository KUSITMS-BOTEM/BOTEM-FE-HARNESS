---
title: 비차단 작업에는 after()를 사용한다
impact: MEDIUM
impactDescription: 응답 시간 단축
tags: server, async, logging, analytics, side-effects
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-after-nonblocking.md (MIT, © Vercel) -->

## 비차단 작업에는 after()를 사용한다

응답이 전송된 뒤 실행할 작업은 Next.js의 `after()`로 예약한다. 이렇게 하면 로깅, 분석 같은 부수 효과가 응답을 막지 않는다.

**잘못된 예 (응답을 차단한다):**

```tsx
import { logUserAction } from '@/app/utils'

export async function POST(request: Request) {
  // 변경 작업 수행
  await updateDatabase(request)
  
  // 로깅이 응답을 차단한다
  const userAgent = request.headers.get('user-agent') || 'unknown'
  await logUserAction({ userAgent })
  
  return new Response(JSON.stringify({ status: 'success' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

**올바른 예 (비차단):**

```tsx
import { after } from 'next/server'
import { headers, cookies } from 'next/headers'
import { logUserAction } from '@/app/utils'

export async function POST(request: Request) {
  // 변경 작업 수행
  await updateDatabase(request)
  
  // 응답 전송 후 로깅
  after(async () => {
    const userAgent = (await headers()).get('user-agent') || 'unknown'
    const sessionCookie = (await cookies()).get('session-id')?.value || 'anonymous'
    
    logUserAction({ sessionCookie, userAgent })
  })
  
  return new Response(JSON.stringify({ status: 'success' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

응답은 즉시 전송되고 로깅은 백그라운드에서 실행된다.

**흔한 사용 사례:**

- 분석 추적
- 감사 로깅
- 알림 전송
- 캐시 무효화
- 정리 작업

**주의 사항:**

- `after()`는 응답이 실패하거나 리다이렉트되어도 실행된다
- Server Actions, Route Handlers, Server Components에서 동작한다

참고: [https://nextjs.org/docs/app/api-reference/functions/after](https://nextjs.org/docs/app/api-reference/functions/after)
