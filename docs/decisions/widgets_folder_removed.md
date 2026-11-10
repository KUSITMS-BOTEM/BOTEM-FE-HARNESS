# widgets 폴더를 없애고 사용 범위별로 재배치한다

> 작성일: 2026-11-10

## 맥락

`src/widgets/{domain}/`는 "특정 도메인에서 쓰는 공통 컴포넌트 조합 + 로직이 합쳐진 마스터 컴포넌트"를 두는 폴더였다. 그런데 실제로는 두 가지 문제가 있었다.

- widgets 안에서도 순수 조합 컴포넌트(예: `WishCard.tsx`)와 로직을 가진 컴포넌트(예: `AddWishBottomSheet.tsx` 216줄, `useState` 6개·`useEffect` 3개)가 혼재했다. "widgets는 로직을 갖지 않는다"는 기존 설명과 실제 코드가 어긋나 있었다.
- 로직을 가진 widget이 길어지면 같은 폴더 `helpers.ts`로 추출하는 관행이 있었는데(`src/widgets/main/helpers.ts`), 이는 [page.tsx Container 분리 결정](page_tsx_container_pattern.md)에서 도입하는 Container 패턴과 본질적으로 같은 문제·같은 해법이었다. 즉 widgets도 결국 "도메인 전용 Container"였던 것.
- widgets는 `src/widgets/{domain}/` 평면 구조로 최상위에 따로 존재해, 실제로 그 widget을 쓰는 페이지(`src/app/.../page.tsx`)와 떨어진 곳에 있어 co-location이 안 됐다.

조사 결과 현재 `widgets/main`, `widgets/payout-account` 모두 **정확히 1개 페이지에서만** import되고 있었다 — 여러 페이지가 공유하는 사례는 아직 없었다.

## 결정

`src/widgets/` 폴더를 전부 없애고, 사용 범위에 따라 아래 규칙으로 재배치한다.

| 사용 범위 | 배치 위치 |
|---|---|
| 1개 페이지에서만 사용 | 그 페이지의 `_components/` |
| 같은 도메인의 여러 페이지가 공유 | 그 라우트들의 가장 가까운 공통 상위 세그먼트의 `_components/` |
| 로직 없이 여러 도메인에서 범용으로 쓰는 순수 조합 | `src/components/`로 승격 |

`_components/` 안의 컴포넌트는 로직을 가질 수 있다 — widgets의 "로직 없음" 제약은 폐지한다. 로직이 길어지면 [Container 패턴](page_tsx_container_pattern.md)과 동일하게 같은 폴더 `helpers.ts`로 추출한다.

현재 시점 기준 `widgets/main`, `widgets/payout-account`는 모두 표의 1번째 유형(1페이지 전용)에 해당해 그대로 각 페이지의 `_components/`로 옮기면 된다. 2번째 유형(도메인 내 여러 페이지 공유)은 아직 실제 사례가 없지만, 향후 같은 도메인에 페이지가 늘어 공유가 필요해지는 시점에 적용되는 규칙이다.

## 근거

- widgets와 Container는 "도메인 전용 로직+마크업 보유 컴포넌트"라는 점에서 같은 성격이다. 두 개념을 따로 유지하면 "로직이 길어지면 어디로 뺄지"에 대한 규칙이 두 군데(`widgets/helpers.ts`, `page.tsx/helpers.ts`)로 쪼개진다 — 하나의 `_components/` + `helpers.ts` 규칙으로 통일하면 일관성이 생긴다.
- co-location: 위젯이 실제로 쓰이는 페이지 바로 옆(`_components/`)에 위치하면 찾기 쉬워진다. 최상위 `src/widgets/`에 도메인명으로 흩어져 있던 것보다 탐색 비용이 낮다.
- 1페이지 전용 vs 도메인 내 공유 vs 범용을 구분하는 건, 공유 범위가 넓어질수록 더 상위(가까운 공통 라우트 → `src/components/`)로 끌어올리는 Next.js의 일반적인 co-location 관례를 그대로 따른 것이다. 범용이지만 로직이 있는 애매한 경우는 이번 결정 범위에서 다루지 않고, 실제로 그런 사례가 생기면 그때 다시 논의한다.

## 버린 대안

- **widgets 폴더를 그대로 유지하고 `_components/`는 Container 전용으로만 신설**: 기존 문제(widgets 내부에 로직 보유 컴포넌트가 섞여 있는 비일관성, co-location 안 됨)가 그대로 남는다.
- **무조건 전부 페이지별 `_components/`로 흡수(공유 규칙 없이)**: 당장은 1페이지:1위젯 관계라 안전하지만, 향후 페이지가 늘어 위젯을 공유해야 하는 순간 다시 끌어올려야 하는 상황이 생긴다. 이를 대비해 "도메인 내 공유 시 공통 상위 세그먼트의 `_components/`"라는 규칙을 미리 정해둔다.
- **공유 시 `src/components/`(범용 공통 컴포넌트)로 승격**: `src/components/`는 "비즈니스 로직과 독립적인 여러 페이지 재사용 공통 UI" 전용이라, 도메인 로직을 가진 컴포넌트를 넣으면 그 경계가 무너진다. 그래서 도메인 내부 공유는 `src/components/`가 아니라 도메인 상위 라우트의 `_components/`로 보낸다.

## 영향

- 새로 도메인 전용 컴포넌트를 만들 때 `src/widgets/`를 더 이상 만들지 않는다.
- 기존 `src/widgets/main/*`, `src/widgets/payout-account/*`를 각각 `src/app/(afterLogin)/main/_components/`, `src/app/auth/payout-account/_components/`로 옮긴다. 이동은 전면 일괄이 아니라 해당 도메인을 건드릴 때 점진적으로 진행한다.
- `.claude/rules/code_style.md`의 의존성 방향(현재 39번째 줄 `app → widgets → hooks → apis → Backend`)에서 `widgets`를 제거하고, 42번째 줄의 `widgets/` 항목 설명 전체를 삭제해야 한다 — 실제 코드 반영 시점에 함께 수정.
- 관련 결정: [page.tsx의 로직·마크업을 Container 컴포넌트로 분리한다](page_tsx_container_pattern.md).
