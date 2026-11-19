# 여러 비동기 출처가 겹쳐 정해지는 상태를 부모에게 알릴 때 effect + useEffectEvent

> 작성일: 2026-11-15
> 브랜치: `feat/83-funding-close-result-ui`
> 결론: **"완료" 조건이 한 이벤트로 안 정해지면 파생 상태 하나를 effect로 지켜보고, 부모 콜백은 `useEffectEvent`로 감싸 deps에서 뺀다**

## 증상 / 문제

`PendingContributionBottomSheet`는 송금 확인이 모두 끝나면 `onAllConfirmed`로 부모(`HomeFundingTab`)에게 알려 결과 공개 시트로 넘긴다. 처음에는 콜백을 effect deps에 넣었다.

```ts
useEffect(() => {
  if (allConfirmed) onAllConfirmed?.();
}, [allConfirmed, onAllConfirmed]);
```

부모가 `onAllConfirmed={() => setOpenSheet("reveal")}`처럼 인라인 함수를 넘기면 렌더할 때마다 deps가 바뀐다. 그래서 `allConfirmed`가 true인 동안 콜백이 반복 호출된다. 지금은 부모가 곧바로 시트를 닫아 문제가 드러나지 않지만, 부작용 있는 콜백(요청·로그 등)을 넘기면 중복 실행된다.

## 원인 / 패턴

React 문서는 "부모에게 상태 변화를 알리려고 effect를 쓰지 말고 이벤트 핸들러에서 호출하라"고 권한다. 하지만 이 경우 완료 조건이 서로 다른 비동기 출처의 조합으로 정해진다.

| 조건                         | 충족 시점                                             |
| ---------------------------- | ----------------------------------------------------- |
| `contributions.length === 0` | mutation 성공 후 `invalidateQueries` 재조회 결과 도착 |
| `toasts.length === 0`        | 2.5초 `setTimeout` 만료 또는 "취소하기" 클릭          |
| `!isFetching`                | 재조회 완료 (빈 목록으로 잘못 판단하는 것 방지)       |

핸들러로 옮기면 타이머 콜백과 재조회 완료 양쪽에서 나머지 조건을 각각 확인해야 한다. `setTimeout` 콜백은 등록 당시의 `contributions`를 보고 있어 ref도 필요하다. 경우를 하나 빠뜨리면 다음 단계로 넘어가지 않는다. **파생 상태 하나(`allConfirmed`)를 계산해 effect로 지켜보는 쪽이 단순하고 안전하다.**

effect를 쓸 때 반복 호출은 `useEffectEvent`(React 19.2+)로 막는다. 콜백을 deps에서 빼면 `allConfirmed`가 false에서 true로 바뀔 때만 실행된다.

```ts
const notifyAllConfirmed = useEffectEvent(() => onAllConfirmed?.());

useEffect(() => {
  if (allConfirmed) notifyAllConfirmed();
}, [allConfirmed]);
```

## 배제한 가설

- **이벤트 핸들러에서 직접 호출**: 위 표처럼 트리거가 세 군데로 흩어지고, 타이머 콜백이 오래된 값을 보는 문제가 생겨 오히려 복잡해진다.
- **부모에서 `useCallback`으로 감싸기**: 호출부마다 신경 써야 하고, 하나라도 빠뜨리면 다시 재발한다. 컴포넌트 안에서 해결하는 편이 낫다.

## 결론 및 참고

- 판단 기준: 알릴 시점이 **하나의 사용자 이벤트**면 핸들러에서 호출한다. **여러 비동기 출처가 겹쳐** 정해지면 파생 상태 + effect를 쓴다.
- effect 안에서 부르는 부모 콜백은 `useEffectEvent`로 감싸고 deps에 넣지 않는다.
- 예시: `src/widgets/home/PendingContributionBottomSheet.tsx` (입금 확인 시트를 `DepositConfirmSheet`로 통합하면서 삭제됨. 코드는 git 기록에서 확인)
- 검증 테스트: `__tests__/PendingContributionBottomSheet.test.tsx`의 "onAllConfirmed가 새 함수로 바뀌어 다시 렌더돼도 한 번만 호출한다" (같이 삭제됨)
