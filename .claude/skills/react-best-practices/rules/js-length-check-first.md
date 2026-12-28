---
title: 배열 비교 시 길이 먼저 확인
impact: MEDIUM-HIGH
impactDescription: 길이가 다르면 비용이 큰 연산 생략
tags: javascript, arrays, performance, optimization, comparison
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/rules/js-length-check-first.md (MIT, © Vercel) -->

## 배열 비교 시 길이 먼저 확인

비용이 큰 연산(정렬, 깊은 동등성 비교, 직렬화)으로 배열을 비교할 때는 길이를 먼저 확인한다. 길이가 다르면 두 배열은 같을 수 없다.

실제 애플리케이션에서 이 최적화는 비교가 자주 실행되는 경로(이벤트 핸들러, 렌더 루프)에서 돌 때 특히 유용하다.

**잘못된 예 (항상 비용이 큰 비교를 실행한다):**

```typescript
function hasChanges(current: string[], original: string[]) {
  // 길이가 달라도 항상 정렬하고 join한다
  return current.sort().join() !== original.sort().join()
}
```

`current.length`가 5이고 `original.length`가 100이어도 O(n log n) 정렬이 두 번 실행된다. 배열을 join하고 문자열을 비교하는 오버헤드도 있다.

**올바른 예 (O(1) 길이 확인 먼저):**

```typescript
function hasChanges(current: string[], original: string[]) {
  // 길이가 다르면 조기 반환한다
  if (current.length !== original.length) {
    return true
  }
  // 길이가 같을 때만 정렬한다
  const currentSorted = current.toSorted()
  const originalSorted = original.toSorted()
  for (let i = 0; i < currentSorted.length; i++) {
    if (currentSorted[i] !== originalSorted[i]) {
      return true
    }
  }
  return false
}
```

이 새로운 방식이 더 효율적인 이유는 다음과 같다:
- 길이가 다르면 배열을 정렬하고 join하는 오버헤드를 피한다
- join된 문자열을 위한 메모리를 사용하지 않는다(큰 배열에서 특히 중요하다)
- 원본 배열을 변경하지 않는다
- 차이를 발견하면 일찍 반환한다
