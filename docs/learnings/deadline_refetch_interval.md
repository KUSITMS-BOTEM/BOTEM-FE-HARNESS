# 마감 시각이 지나면 화면이 저절로 마감 상태로 바뀌게 하기 — refetchInterval 함수로 마감 시각에 재조회

> 작성일: 2026-12-01
> 브랜치: `feat/288-funding-deadline-refetch-timer`
> 결론: **useEffect + setTimeout 훅을 따로 만들지 말고, 쿼리의 `refetchInterval` 함수가 `getDeadlineRefetchInterval`(남은 마감 중 가장 빠른 시각까지의 ms)을 돌려주게 한다**

## 증상 / 문제

홈 펀딩 카드, 추천 상품의 '펀딩 중' 뱃지, 친구 목록의 '펀딩 중' 배지가 마감 시각이 지나도 새로고침 전까지 '진행 중'으로 남았다.
그 상태에서 버튼을 누르면 그제서야 FUNDING_020(이미 마감된 펀딩)이 떴다.
응답에 남은 일수(`remainingDays`)·진행 여부(`fundingInProgress`)만 있어 타이머를 걸 수 없었다.
그래서 BE에 마감 시각 필드(`deadline`, `fundingDeadline`)를 요청해 받았다.

## 원인 / 패턴

TanStack Query v5의 `refetchInterval`은 함수를 받는다.
이 함수는 쿼리가 갱신될 때마다(`onQueryUpdate` → `#updateTimers`) 다시 계산된다.
그래서 "다음 마감까지 남은 ms"를 돌려주면 아래 순서로 동작한다.

마감 시각에 재조회 → 새 응답으로 다음 마감 계산 → 남은 마감이 없으면 `false`로 멈춤

컴포넌트 쪽 `useEffect`나 타이머 정리 코드는 필요 없다.

```ts
refetchInterval: query =>
  getDeadlineRefetchInterval(
    query.state.data?.fundingCards
      .filter(card => card.cardType === "IN_PROGRESS")
      .map(card => card.deadline) ?? [],
  ),
```

`getDeadlineRefetchInterval`([src/utils/funding/getDeadlineRefetchInterval.ts](../../src/utils/funding/getDeadlineRefetchInterval.ts))이 처리하는 것:

- **서울 시각으로 해석**: 서버 date-time은 시간대 표기가 없다(`2026-12-10T23:59:59.999999`). `new Date(값)`은 브라우저 시간대로 읽으므로 `+09:00`을 붙여 파싱한다. D-day 계산(`getDDayLabel`)도 서울 기준이라 같은 기준이다.
- **마이크로초 자르기**: 6자리 소수는 브라우저마다 해석이 달라 밀리초 3자리까지만 쓴다.
- **1초 여유**: 서버가 마감을 반영한 뒤에 받도록 마감 시각 + 1초에 재조회한다.
- **타이머 상한**: 지연이 2^31-1ms(약 24.8일)를 넘으면 타이머가 즉시 실행된다. 그래서 상한으로 자르고, 깨어나면 남은 시간을 다시 계산한다.
- 지난 시각·`null`·형식이 틀린 값은 건너뛴다. 남은 게 없으면 `false`를 돌려준다.

폴링과 겹치는 화면(펀딩 상세·관리 상세)은 `shorterRefetchInterval(폴링 간격, 마감 간격)`으로 먼저 오는 쪽을 쓴다.

### 응답마다 "진행 중"을 먼저 거른다

| 쿼리                                                       | 타이머 대상                       | 이유                                                                                           |
| ---------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `useHomeFundingsQuery`                                     | `cardType === "IN_PROGRESS"` 카드 | 조기 마감 카드는 `CLOSED_UNOPENED`인데 원래 마감 시각이 미래라 걸리면 불필요한 재조회가 생긴다 |
| `useRecommendedProductsQuery`·`useRecommendedProductQuery` | `fundingInProgress === true`      | 마감 뒤에도 완료·취소 전까지 `fundingId`·`deadline`이 남는다                                   |
| `useFriendsQuery`                                          | `fundingDeadline` 전체            | 진행 중일 때만 값이 오고 없으면 `null`                                                         |
| `useFundingDetailQuery`·`useFundingManagementQuery`        | 진행 중 상태일 때의 `deadline`    | 폴링 간격과 `shorterRefetchInterval`로 합친다                                                  |

### 알고 쓰는 한계

- **백그라운드 탭**: `focusManager`가 포커스 없음으로 보면 그 회차는 조회하지 않는다. 기본 `staleTime` 0이라 탭으로 돌아오면 포커스 재조회로 반영된다.
- **기기 시계가 서버보다 빠를 때**: 재조회 시점에 서버는 아직 진행 중이라고 응답하는데, 기기 기준으로는 마감이 지나 타이머가 다시 걸리지 않는다. 화면에 다시 들어오거나 포커스가 돌아오면 반영된다. 단순성을 위해 재시도는 넣지 않았다.
- **서프라이즈 카드 공개 시각**: 주최자의 서프라이즈 카드가 공개 시각에 홈에서 사라지는 시점은 홈 응답에 `revealAt`이 없어 잡지 못한다.

## 배제한 가설

- **`useEffect` + `setTimeout` 공용 훅**: 화면마다 훅을 붙이고 정리 코드가 필요하다. 같은 쿼리를 여러 화면이 구독하면 타이머가 중복된다. `refetchInterval`은 옵저버 단위로 TanStack이 관리한다.
- **짧은 고정 주기 폴링**: 마감과 무관한 요청이 계속 나간다.

## 결론 및 참고

- 새로 "시각이 되면 상태가 바뀌는" 응답을 다룰 때는 BE에 정확한 시각 필드를 요청하고, 위 패턴으로 `refetchInterval`에 연결한다.
- 테스트: `vi.useFakeTimers({ shouldAdvanceTime: true })` + `vi.setSystemTime` + `focusManager.setFocused(true)` 뒤 `vi.advanceTimersByTimeAsync`로 마감 전후 호출 횟수를 검증한다. 예: [useHomeFundingsQuery.test.ts](../../src/hooks/queries/home/__tests__/useHomeFundingsQuery.test.ts)
