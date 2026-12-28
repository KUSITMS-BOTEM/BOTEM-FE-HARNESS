---
title: 비동기 플래그보다 저비용 조건을 먼저 확인한다
impact: HIGH
impactDescription: 동기 가드가 이미 실패한 경우 불필요한 비동기 작업 방지
tags: async, await, feature-flags, short-circuit, conditional
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/async-cheap-condition-before-await.md (MIT, © Vercel) -->

## 비동기 플래그보다 저비용 조건을 먼저 확인한다

어떤 분기가 플래그나 원격 값을 `await`하면서 **저비용 동기** 조건(로컬 props, 요청 메타데이터, 이미 로드된 상태)도 요구한다면, 저비용 조건을 **먼저** 평가한다. 그렇지 않으면 복합 조건이 절대 참이 될 수 없는 경우에도 비동기 호출 비용을 치른다.

이는 `flag && cheapCondition` 형태의 검사에 [Defer Await Until Needed](./async-defer-await.md)를 특화한 것이다.

**잘못된 예:**

```typescript
const someFlag = await getFlag()

if (someFlag && someCondition) {
  // ...
}
```

**올바른 예:**

```typescript
if (someCondition) {
  const someFlag = await getFlag()
  if (someFlag) {
    // ...
  }
}
```

`getFlag`가 네트워크, 기능 플래그 서비스, `React.cache` / DB 작업을 사용할 때 중요하다. `someCondition`이 false일 때 호출을 건너뛰면 콜드 패스에서 그 비용이 없어진다.

`someCondition`이 비싸거나, 플래그에 의존하거나, 부수 효과를 정해진 순서로 실행해야 한다면 원래 순서를 유지한다.
