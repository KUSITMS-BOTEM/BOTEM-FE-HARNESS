---
title: 정적 I/O를 모듈 수준으로 끌어올린다
impact: HIGH
impactDescription: 요청마다 반복되는 파일/네트워크 I/O 방지
tags: server, io, performance, next.js, route-handlers, og-image
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-hoist-static-io.md (MIT, © Vercel) -->

## 정적 I/O를 모듈 수준으로 끌어올린다

**영향도: HIGH (요청마다 반복되는 파일/네트워크 I/O 방지)**

route handler나 서버 함수에서 정적 자산(폰트, 로고, 이미지, 설정 파일)을 로드할 때는 I/O 작업을 모듈 수준으로 끌어올린다. 모듈 수준 코드는 요청마다가 아니라 모듈이 처음 import될 때 한 번 실행된다. 이렇게 하면 호출할 때마다 실행되던 불필요한 파일 시스템 읽기나 네트워크 조회가 사라진다.

**잘못된 예 (요청마다 폰트 파일을 읽는다):**

```typescript
// app/api/og/route.tsx
import { ImageResponse } from 'next/og'

export async function GET(request: Request) {
  // 모든 요청마다 실행된다 - 비용이 크다!
  const fontData = await fetch(
    new URL('./fonts/Inter.ttf', import.meta.url)
  ).then(res => res.arrayBuffer())

  const logoData = await fetch(
    new URL('./images/logo.png', import.meta.url)
  ).then(res => res.arrayBuffer())

  return new ImageResponse(
    <div style={{ fontFamily: 'Inter' }}>
      <img src={logoData} />
      Hello World
    </div>,
    { fonts: [{ name: 'Inter', data: fontData }] }
  )
}
```

**올바른 예 (모듈 초기화 때 한 번만 로드한다):**

```typescript
// app/api/og/route.tsx
import { ImageResponse } from 'next/og'

// 모듈 수준: 모듈이 처음 import될 때 한 번만 실행된다
const fontData = fetch(
  new URL('./fonts/Inter.ttf', import.meta.url)
).then(res => res.arrayBuffer())

const logoData = fetch(
  new URL('./images/logo.png', import.meta.url)
).then(res => res.arrayBuffer())

export async function GET(request: Request) {
  // 이미 시작된 promise를 await한다
  const [font, logo] = await Promise.all([fontData, logoData])

  return new ImageResponse(
    <div style={{ fontFamily: 'Inter' }}>
      <img src={logo} />
      Hello World
    </div>,
    { fonts: [{ name: 'Inter', data: font }] }
  )
}
```

**올바른 예 (모듈 수준의 동기 fs):**

```typescript
// app/api/og/route.tsx
import { ImageResponse } from 'next/og'
import { readFileSync } from 'fs'
import { join } from 'path'

// 모듈 수준의 동기 읽기 - 모듈 초기화 중에만 차단한다
const fontData = readFileSync(
  join(process.cwd(), 'public/fonts/Inter.ttf')
)

const logoData = readFileSync(
  join(process.cwd(), 'public/images/logo.png')
)

export async function GET(request: Request) {
  return new ImageResponse(
    <div style={{ fontFamily: 'Inter' }}>
      <img src={logoData} />
      Hello World
    </div>,
    { fonts: [{ name: 'Inter', data: fontData }] }
  )
}
```

**잘못된 예 (호출마다 설정을 읽는다):**

```typescript
import fs from 'node:fs/promises'

export async function processRequest(data: Data) {
  const config = JSON.parse(
    await fs.readFile('./config.json', 'utf-8')
  )
  const template = await fs.readFile('./template.html', 'utf-8')

  return render(template, data, config)
}
```

**올바른 예 (설정과 템플릿을 모듈 수준으로 끌어올린다):**

```typescript
import fs from 'node:fs/promises'

const configPromise = fs
  .readFile('./config.json', 'utf-8')
  .then(JSON.parse)
const templatePromise = fs.readFile('./template.html', 'utf-8')

export async function processRequest(data: Data) {
  const [config, template] = await Promise.all([
    configPromise,
    templatePromise,
  ])

  return render(template, data, config)
}
```

이 패턴을 사용할 때:

- OG 이미지 생성용 폰트를 로드할 때
- 정적 로고, 아이콘, 워터마크를 로드할 때
- 런타임에 바뀌지 않는 설정 파일을 읽을 때
- 이메일 템플릿 등 정적 템플릿을 로드할 때
- 모든 요청에서 동일한 정적 자산

이 패턴을 사용하지 않을 때:

- 요청이나 사용자마다 달라지는 자산
- 런타임에 바뀔 수 있는 파일(대신 TTL 캐싱을 사용한다)
- 계속 올려두면 메모리를 너무 많이 차지하는 큰 파일
- 메모리에 남아서는 안 되는 민감한 데이터

Vercel의 [Fluid Compute](https://vercel.com/docs/fluid-compute)에서는 여러 동시 요청이 같은 함수 인스턴스를 공유하므로 모듈 수준 캐싱이 특히 효과적이다. 정적 자산이 요청 간에 메모리에 유지되어 콜드 스타트 비용이 없다.

전통적인 서버리스에서는 콜드 스타트마다 모듈 수준 코드가 다시 실행되지만, 이후의 웜 호출은 인스턴스가 재활용될 때까지 로드된 자산을 재사용한다.
