---
title: 함수형 setState 업데이트 사용하기
impact: MEDIUM
impactDescription: stale closure와 불필요한 콜백 재생성을 방지한다
tags: react, hooks, useState, useCallback, callbacks, closures
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/rerender-functional-setstate.md (MIT, © Vercel) -->

## 함수형 setState 업데이트 사용하기

현재 state 값을 기반으로 state를 갱신할 때는 state 변수를 직접 참조하지 말고 setState의 함수형 업데이트를 사용한다. stale closure를 방지하고, 불필요한 의존성을 없애며, 안정적인 콜백 참조를 만든다.

**잘못된 예 (state를 의존성으로 요구한다):**

```tsx
function TodoList() {
  const [items, setItems] = useState(initialItems)
  
  // 콜백이 items에 의존해야 하며, items가 바뀔 때마다 재생성된다
  const addItems = useCallback((newItems: Item[]) => {
    setItems([...items, ...newItems])
  }, [items])  // ❌ items 의존성이 재생성을 유발한다
  
  // 의존성을 빠뜨리면 stale closure 위험이 있다
  const removeItem = useCallback((id: string) => {
    setItems(items.filter(item => item.id !== id))
  }, [])  // ❌ items 의존성 누락 - 오래된 items를 사용한다!
  
  return <ItemsEditor items={items} onAdd={addItems} onRemove={removeItem} />
}
```

첫 번째 콜백은 `items`가 바뀔 때마다 재생성되어 자식 컴포넌트가 불필요하게 리렌더될 수 있다. 두 번째 콜백에는 stale closure 버그가 있어 항상 초기 `items` 값을 참조한다.

**올바른 예 (안정적인 콜백, stale closure 없음):**

```tsx
function TodoList() {
  const [items, setItems] = useState(initialItems)
  
  // 안정적인 콜백, 재생성되지 않는다
  const addItems = useCallback((newItems: Item[]) => {
    setItems(curr => [...curr, ...newItems])
  }, [])  // ✅ 의존성이 필요 없다
  
  // 항상 최신 state를 사용하며 stale closure 위험이 없다
  const removeItem = useCallback((id: string) => {
    setItems(curr => curr.filter(item => item.id !== id))
  }, [])  // ✅ 안전하고 안정적이다
  
  return <ItemsEditor items={items} onAdd={addItems} onRemove={removeItem} />
}
```

**장점:**

1. **안정적인 콜백 참조** - state가 바뀌어도 콜백을 재생성할 필요가 없다
2. **stale closure 없음** - 항상 최신 state 값으로 동작한다
3. **의존성 감소** - 의존성 배열이 단순해지고 메모리 누수가 줄어든다
4. **버그 예방** - React 클로저 버그의 가장 흔한 원인을 없앤다

**함수형 업데이트를 사용할 때:**

- 현재 state 값에 의존하는 모든 setState
- useCallback/useMemo 안에서 state가 필요할 때
- state를 참조하는 이벤트 핸들러
- state를 갱신하는 비동기 작업

**직접 업데이트해도 괜찮을 때:**

- state를 정적 값으로 설정할 때: `setCount(0)`
- props/인자로만 state를 설정할 때: `setName(newName)`
- state가 이전 값에 의존하지 않을 때

**참고:** 프로젝트에 [React Compiler](https://react.dev/learn/react-compiler)가 활성화되어 있으면 컴파일러가 일부 경우를 자동으로 최적화할 수 있다. 그래도 정확성을 위해, 그리고 stale closure 버그를 방지하기 위해 함수형 업데이트를 권장한다.
