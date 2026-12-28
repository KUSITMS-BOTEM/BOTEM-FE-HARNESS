---
title: Boolean Prop 증식을 피한다
impact: CRITICAL
impactDescription: 유지보수 불가능한 컴포넌트 variant 방지
tags: composition, props, architecture
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/composition-patterns/rules/architecture-avoid-boolean-props.md (MIT, © Vercel) -->

## Boolean Prop 증식을 피한다

컴포넌트 동작을 바꾸려고 `isThread`, `isEditing`, `isDMThread` 같은 boolean
prop을 추가하지 않는다. boolean 하나마다 가능한 상태가 두 배가 되고 유지보수할
수 없는 조건 로직이 생긴다. 대신 컴포지션을 사용한다.

**잘못된 예 (boolean prop이 지수적 복잡도를 만든다):**

```tsx
function Composer({
  onSubmit,
  isThread,
  channelId,
  isDMThread,
  dmId,
  isEditing,
  isForwarding,
}: Props) {
  return (
    <form>
      <Header />
      <Input />
      {isDMThread ? (
        <AlsoSendToDMField id={dmId} />
      ) : isThread ? (
        <AlsoSendToChannelField id={channelId} />
      ) : null}
      {isEditing ? (
        <EditActions />
      ) : isForwarding ? (
        <ForwardActions />
      ) : (
        <DefaultActions />
      )}
      <Footer onSubmit={onSubmit} />
    </form>
  )
}
```

**올바른 예 (컴포지션이 조건문을 없앤다):**

```tsx
// 채널 작성기
function ChannelComposer() {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <Composer.Footer>
        <Composer.Attachments />
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// 스레드 작성기 - "채널에도 보내기" 필드를 추가한다
function ThreadComposer({ channelId }: { channelId: string }) {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <AlsoSendToChannelField id={channelId} />
      <Composer.Footer>
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// 편집 작성기 - 푸터 액션이 다르다
function EditComposer() {
  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer>
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.CancelEdit />
        <Composer.SaveEdit />
      </Composer.Footer>
    </Composer.Frame>
  )
}
```

각 variant는 무엇을 렌더하는지 명시적으로 드러낸다. 거대한 단일 부모를 공유하지
않고도 내부 구성 요소를 공유할 수 있다.
