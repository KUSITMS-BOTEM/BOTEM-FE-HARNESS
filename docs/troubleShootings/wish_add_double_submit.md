# 위시 담기 버튼 연타 시 중복 요청 (동기 잠금)

- 분류: 트러블슈팅
- 날짜: 2026-11-11
- 관련: 이슈 #72, 브랜치 `feat/72-add-wish-redirect-to-detail`, [RecommendedProductDetailContainer.tsx](../../src/widgets/recommended-product/RecommendedProductDetailContainer.tsx), [useAddWishMutation.ts](../../src/hooks/mutations/wish/useAddWishMutation.ts)

원인 분석과 패턴(클릭 직후 틈·성공 직후 틈, 버린 대안)은 [mutation_button_double_submit.md](../learnings/mutation_button_double_submit.md)에 있다. 여기에는 문제, 해결, 수치만 남긴다.

## 문제 상황

추천 상품 상세의 "위시에 담기" 버튼은 `isPending`일 때 막아 두었는데도 더블클릭처럼 빠르게 연타하면 `POST /api/wishes`가 두 번 나갈 수 있었고, 성공 직후 `router.replace`로 이동하는 동안에도 버튼이 잠깐 다시 눌렸다. 백엔드가 같은 상품의 중복 담기를 막는지는 확인하지 못해, 막지 않는다면 위시가 중복 생성될 수 있다.

## 해결

컨테이너에 `useRef` 잠금을 두고 클릭 핸들러에서 렌더와 무관하게 동기로 확인했다. 잠금은 실패(`onError`)할 때만 풀고, 성공하면 화면이 전환될 때까지 유지한다. 버튼의 시각 상태는 `isPending || isSuccess`로 맞췄다. `RecommendedProductDetailContainer.test.tsx`에서 연타해도 `addWish`가 1회만 호출되고, 실패하면 잠금이 풀리고, 성공 뒤에는 버튼이 비활성화되는 것을 검증한다.

2026-11-30에 `useRef` 잠금을 컴포넌트 state 잠금으로 바꿨다([tanstack_query.md](../../.claude/rules/tanstack_query.md) 「중복 클릭 방지」). 버튼의 로딩 상태는 `isAdding || isPending`이고 실패할 때만 풀린다.

## 개선 결과

| 지표                           | 개선 전                                | 개선 후                                                 | 측정 도구                                       |
| ------------------------------ | -------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| 연타(더블클릭) 시 담기 요청 수 | 미측정 (2회 발생 가능성을 코드로 추정) | 단위 테스트 기준 1회 (`dblClick` 후 `addWish` 호출 1회) | Vitest + Testing Library (실제 브라우저 미측정) |

개선 전 수치는 재현하지 못했다. 단위 테스트는 `mutate`를 모킹해 `isPending`이 바뀌지 않는 상황을 만든 것이라 실제 TanStack Query의 반영 시점과 같다는 보장은 없다.

state 잠금으로 바꾼 뒤(2026-11-30):

| 시나리오 (각 10회)               | 회당 `POST /api/wishes` | 측정 도구              |
| -------------------------------- | ----------------------- | ---------------------- |
| 간격 0ms 더블클릭, 응답 300ms    | 1건                     | Playwright 마우스 입력 |
| 20ms 간격 100회 클릭, 응답 즉시  | 1건                     | Playwright 마우스 입력 |
| 20ms 간격 100회 클릭, 응답 500ms | 1건                     | Playwright 마우스 입력 |

측정 조건: 데스크탑 Chromium, 로컬 `next dev`, API 응답은 브라우저에서 가로챈 가짜 응답. 모바일 실기기·Safari는 미측정이고 잠금을 뺀 대조군은 측정하지 않았다. 측정 방법(후속): DevTools Network 탭에서 `POST /api/wishes` 건수를 Slow 4G로 20회 이상 더블클릭해 세고, 잠금을 뺀 빌드와 비교한다.

## 남은 한계

- 잠금은 컨테이너 인스턴스 단위라 같은 상품을 여러 탭이나 다른 경로로 담는 중복은 막지 못한다. 근본적으로는 백엔드의 중복 담기 방어(또는 멱등 키)가 필요하다.
- 같은 패턴(`mutate` 버튼 + 성공 후 `router.replace`)을 쓰는 다른 화면은 점검하지 않았다.
