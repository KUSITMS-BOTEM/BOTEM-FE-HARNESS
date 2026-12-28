---
title: 명시적인 컴포넌트 Variant를 만든다
impact: MEDIUM
impactDescription: 스스로 설명하는 코드, 숨은 조건문 없음
tags: composition, variants, architecture
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/patterns-explicit-variants.md (MIT, © Vercel) -->

## 명시적인 컴포넌트 Variant를 만든다

boolean prop이 많은 컴포넌트 하나 대신 명시적인 variant 컴포넌트를 만든다. 각
variant는 필요한 조각을 조합한다. 코드가 스스로를 설명한다.

**잘못된 예 (컴포넌트 하나에 여러 모드):**

```tsx
// 이 컴포넌트는 실제로 무엇을 렌더할까?
<Composer
  isThread
  isEditing={false}
  channelId='abc'
  showAttachments
  showFormatting={false}
/>
```

**올바른 예 (명시적인 variant):**

```tsx
// 무엇을 렌더하는지 바로 알 수 있다
<ThreadComposer channelId="abc" />

// 또는
<EditMessageComposer messageId="xyz" />

// 또는
<ForwardMessageComposer messageId="123" />
```

각 구현은 고유하고 명시적이며 자체 완결적이다. 그러면서도 공유 부품을 사용할 수
있다.

**구현:**

```tsx
function ThreadComposer({ channelId }: { channelId: string }) {
  return (
    <ThreadProvider channelId={channelId}>
      <Composer.Frame>
        <Composer.Input />
        <AlsoSendToChannelField channelId={channelId} />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.Submit />
        </Composer.Footer>
      </Composer.Frame>
    </ThreadProvider>
  )
}

function EditMessageComposer({ messageId }: { messageId: string }) {
  return (
    <EditMessageProvider messageId={messageId}>
      <Composer.Frame>
        <Composer.Input />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.CancelEdit />
          <Composer.SaveEdit />
        </Composer.Footer>
      </Composer.Frame>
    </EditMessageProvider>
  )
}

function ForwardMessageComposer({ messageId }: { messageId: string }) {
  return (
    <ForwardMessageProvider messageId={messageId}>
      <Composer.Frame>
        <Composer.Input placeholder="Add a message, if you'd like." />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.Mentions />
        </Composer.Footer>
      </Composer.Frame>
    </ForwardMessageProvider>
  )
}
```

각 variant는 다음을 명시한다.

- 어떤 provider/state를 사용하는지
- 어떤 UI 요소를 포함하는지
- 어떤 액션을 쓸 수 있는지

따져봐야 할 boolean prop 조합이 없다. 불가능한 상태도 없다.
