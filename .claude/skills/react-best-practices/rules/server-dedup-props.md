---
title: RSC Props의 중복 직렬화를 피한다
impact: LOW
impactDescription: 중복 직렬화를 피해 네트워크 페이로드 감소
tags: server, rsc, serialization, props, client-components
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-dedup-props.md (MIT, © Vercel) -->

## RSC Props의 중복 직렬화를 피한다

**영향도: LOW (중복 직렬화를 피해 네트워크 페이로드 감소)**

RSC→클라이언트 직렬화는 값이 아니라 객체 참조를 기준으로 중복을 제거한다. 같은 참조는 한 번만 직렬화하고, 새 참조는 다시 직렬화한다. 변환(`.toSorted()`, `.filter()`, `.map()`)은 서버가 아니라 클라이언트에서 한다.

**잘못된 예 (배열이 중복된다):**

```tsx
// RSC: 문자열 6개 전송 (배열 2개 × 항목 3개)
<ClientList usernames={usernames} usernamesOrdered={usernames.toSorted()} />
```

**올바른 예 (문자열 3개 전송):**

```tsx
// RSC: 한 번만 전송
<ClientList usernames={usernames} />

// 클라이언트: 여기서 변환
'use client'
const sorted = useMemo(() => [...usernames].sort(), [usernames])
```

**중첩 데이터의 중복 제거 동작:**

중복 제거는 재귀적으로 동작한다. 영향은 데이터 타입에 따라 다르다.

- `string[]`, `number[]`, `boolean[]`: **영향 큼(HIGH)** - 배열과 모든 원시값이 완전히 중복된다
- `object[]`: **영향 작음(LOW)** - 배열은 중복되지만 중첩 객체는 참조로 중복 제거된다

```tsx
// string[] - 전부 중복된다
usernames={['a','b']} sorted={usernames.toSorted()} // 문자열 4개 전송

// object[] - 배열 구조만 중복된다
users={[{id:1},{id:2}]} sorted={users.toSorted()} // 배열 2개 + 고유 객체 2개 전송 (4개가 아니다)
```

**중복 제거를 깨는 연산(새 참조를 만든다):**

- 배열: `.toSorted()`, `.filter()`, `.map()`, `.slice()`, `[...arr]`
- 객체: `{...obj}`, `Object.assign()`, `structuredClone()`, `JSON.parse(JSON.stringify())`

**추가 예시:**

```tsx
// ❌ 나쁨
<C users={users} active={users.filter(u => u.active)} />
<C product={product} productName={product.name} />

// ✅ 좋음
<C users={users} />
<C product={product} />
// 필터링/구조 분해는 클라이언트에서 한다
```

**예외:** 변환 비용이 크거나 클라이언트에 원본이 필요 없으면 파생 데이터를 전달한다.
