---
title: 중첩 데이터 병렬 조회
impact: CRITICAL
impactDescription: 서버 측 워터폴 제거
tags: server, rsc, parallel-fetching, promise-chaining
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/server-parallel-nested-fetching.md (MIT, © Vercel) -->

## 중첩 데이터 병렬 조회

중첩 데이터를 병렬로 조회할 때는 의존 조회를 항목별 promise 안에서 연결해, 느린 항목 하나가 나머지를 막지 않게 한다.

**잘못된 예 (느린 항목 하나가 모든 중첩 조회를 막는다):**

```tsx
const chats = await Promise.all(
  chatIds.map(id => getChat(id))
)

const chatAuthors = await Promise.all(
  chats.map(chat => getUser(chat.author))
)
```

100개 중 `getChat(id)` 하나가 극단적으로 느리면, 나머지 99개 채팅의 작성자는 데이터가 준비되었는데도 로드를 시작하지 못한다.

**올바른 예 (항목마다 자신의 중첩 조회를 연결한다):**

```tsx
const chatAuthors = await Promise.all(
  chatIds.map(id => getChat(id).then(chat => getUser(chat.author)))
)
```

각 항목이 `getChat` → `getUser`를 독립적으로 연결하므로, 느린 채팅이 다른 채팅의 작성자 조회를 막지 않는다.
