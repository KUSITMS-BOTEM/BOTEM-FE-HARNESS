# 위시 담기 직후 상세 진입 시 스켈레톤 제거 (캐시 프리필)

- 분류: 최적화
- 날짜: 2026-11-11
- 관련: 이슈 #72, 브랜치 `feat/72-add-wish-redirect-to-detail`, [useAddWishMutation.ts](../../src/hooks/mutations/wish/useAddWishMutation.ts), [useWishQuery.ts](../../src/hooks/queries/wish/useWishQuery.ts)

## 문제 상황

추천 상품 상세(`/wish/recommended/[productId]`)에서 "위시에 담기"에 성공하면 위시 상세(`/wish/[wishId]`)로 보내려 했다. 위시 상세는 진입하면 `GET /api/wishes/:wishId`를 호출하고, 응답이 오기 전까지 `ProductDetailViewSkeleton`을 보여준다.

그런데 담기 요청(`POST /api/wishes`)의 응답이 이미 `WishResponse` 전체를 돌려준다. 같은 데이터를 방금 받아 놓고도 이동 직후 다시 불러오느라, 사용자는 "담기 완료 → 로딩 스켈레톤 → 같은 화면"을 보게 된다. 기존 코드는 이동 자체가 임시(`/wish/recommended`로 복귀, TODO)였다.

## 과정

- 위시 상세는 별도 라우트로 유지하기로 했다. 한 컴포넌트가 상품/위시 두 데이터 소스와 두 모드를 분기하게 되고, 새로고침 시 "이미 담은 상품인지" 알 API도 없기 때문이다. 이동 방식은 `router.replace`로 정해 뒤로가기가 "위시에 담기" 화면으로 되돌아가지 않게 했다.
- 스켈레톤을 없애는 방법으로, POST 응답을 위시 상세의 쿼리 캐시에 미리 넣는 방식을 택했다. `useWishQuery`의 키는 `["wishes", wishId]`이고 `wishId`는 `useParams`의 **문자열**이라, 응답의 숫자 id를 그대로 키에 쓰면 캐시가 적중하지 않는다. `String(wish.id)`로 맞춰야 한다.
- `clientApi.post`는 `T | null`을 반환해(`unwrap`) `tsc`가 `wish`의 null 가능성을 지적했다. 성공인데 data가 비어 있는 계약 위반 상황은 이전 동작(`/wish/recommended` 복귀)으로 폴백한다.

## 해결

`onSuccess`에서 캐시를 채운 뒤 응답 id로 이동한다. 기존 TODO와 임시 이동은 제거했다.

```ts
onSuccess: wish => {
  if (!wish) return router.replace("/wish/recommended");
  queryClient.setQueryData(["wishes", String(wish.id)], wish);
  router.replace(`/wish/${wish.id}`);
},
```

단위 테스트(`useAddWishMutation.test.ts`)로 이동 경로, 캐시 키(`["wishes", "7"]`), null 폴백, 실패 시 캐시 미변경을 검증한다.

## 개선 결과

| 지표                                   | 개선 전                    | 개선 후                                     | 측정 도구                             |
| -------------------------------------- | -------------------------- | ------------------------------------------- | ------------------------------------- |
| 위시 상세 진입 직후 스켈레톤 노출 시간 | 미측정 (GET 응답 도착까지) | 미측정 (프리필 캐시가 있어 0일 것으로 예상) | 미측정 — 아래 「측정 방법」 참고      |
| 담기 후 위시 상세에서 발생하는 요청 수 | 미측정 (GET 1회 예상)      | 미측정 (백그라운드 재조회 GET 1회 예상)     | 미측정 — 브라우저 DevTools Network 탭 |

**참고(측정값 아님)**: MSW 개발 환경의 `GET /api/wishes/:wishId` 핸들러에 `delay(1000)`이 걸려 있어, 개선 전에는 mock 기준으로 스켈레톤이 약 1초 보이도록 설계돼 있다. 실제 백엔드의 응답 시간은 따로 확인하지 못했다.

이번 변경은 코드·단위 테스트로만 검증했고 브라우저에서 직접 측정하지 않았다. 위 수치는 모두 미측정이며, 추정과 측정을 구분해 두었다.

### 측정 방법 (후속)

- 개선 전: `useAddWishMutation`의 프리필 줄을 주석 처리한 상태에서, 추천 상세 → 위시 담기 → 위시 상세 진입을 DevTools Performance 탭으로 녹화해 스켈레톤이 사라질 때까지의 시간을 기록한다.
- 개선 후: 같은 시나리오를 프리필 적용 상태로 반복한다. 네트워크는 Slow 4G 등으로 고정하고 5회 이상 평균을 낸다.
- 요청 수는 Network 탭에서 `/api/wishes/:id` GET 건수를 센다.

## 남은 한계

- `useWishQuery`와 전역 기본값 모두 `staleTime`이 0이라, 프리필 후에도 위시 상세가 마운트될 때 백그라운드 재조회가 한 번 일어난다. 스켈레톤은 사라지지만 네트워크 요청은 줄지 않는다. 요청까지 없애려면 `staleTime`을 두어야 하는데, 위시 상태(펀딩 진행 등)가 바뀔 수 있어 별도 판단이 필요하다.
- MSW의 `GET /api/wishes/:wishId`는 항상 id 1 상품을 반환해, 재조회가 끝나면 화면 내용이 mock 값으로 바뀔 수 있다. 실제 백엔드에서는 해당 없다.
