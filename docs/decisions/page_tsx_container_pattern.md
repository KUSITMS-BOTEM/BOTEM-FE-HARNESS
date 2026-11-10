# page.tsx의 로직·마크업을 Container 컴포넌트로 분리한다

> 작성일: 2026-11-10

## 맥락

`page.tsx`에 상태·이벤트 핸들러·데이터 가공 로직이 섞여 들어가면서, 길이가 40~60줄을 넘는 "애매한" 페이지가 늘어났다. 기존 컨벤션은 "page.tsx 로직이 길어지면 같은 폴더 `helpers.ts`로 순수 함수를 추출"하는 것이었는데, 이 규칙만으로는 두 가지가 해결되지 않았다.

- `helpers.ts`는 순수 함수만 뽑아낼 수 있고, JSX·상태·이벤트 핸들러는 여전히 `page.tsx`에 남는다.
- 추출 기준이 "길이"뿐이라 페이지마다 `helpers.ts`가 난립하고, 어디까지가 페이지의 책임이고 어디부터가 컴포넌트의 책임인지 경계가 불명확했다.

실제 조사 결과(`src/app/auth/payout-account/page.tsx` 155줄, `src/app/(afterLogin)/wish/[wishId]/page.tsx` 119줄 등)에서 이 문제가 코드로 확인됨.

## 결정

`page.tsx`는 **라우팅 진입점**으로만 쓰고, 로직과 마크업(JSX) 모두 같은 라우트 세그먼트의 `_components/{Domain}Container.tsx`로 옮긴다. `page.tsx`에 남겨도 되는 건 아래 표의 ✅ 항목뿐이다.

| 로직 | page.tsx 작성 | 이유 |
|---|---|---|
| 컴포넌트 조합 | ✅ | 페이지 구성의 역할 |
| Metadata 설정 | ✅ | Next.js 페이지 고유 기능 |
| 서버 데이터 Fetching | ✅ | Server Component의 장점 |
| 인증 및 권한 검사 | ✅ | 페이지 진입 단계에서 처리 가능 |
| Redirect / NotFound | ✅ | Next.js 페이지 제어 기능 |
| 복잡한 상태 관리 | ❌ | 별도 Hook으로 분리 |
| 이벤트 핸들러 | ❌ | Container로 분리 |
| 비즈니스 로직 | ❌ | 별도 Hook 또는 모듈로 분리 |
| API 호출 로직 | ❌ | API 함수나 Query Hook으로 분리 |

`return` 전체를 Container로 밀어넣을 필요는 없다. 페이지 틀을 잡는 최상위 wrapper(예: 최상위 `<div>`) 정도는 `page.tsx`에 남기고, 그 **내부** 요소들만 Container로 분리한다.

데이터를 넘기는 방식은 fetch 주체에 따라 다르다.

- **서버 컴포넌트(서버에서 직접 fetch)**: `page.tsx`가 fetch한 결과를 `initialData` 같은 props로 Container에 내려준다.
  ```tsx
  import { getDashboard } from '@/apis/dashboard';
  import DashboardContainer from './_components/DashboardContainer';

  export default async function DashboardPage() {
    const data = await getDashboard();
    return <DashboardContainer initialData={data} />;
  }
  ```
- **클라이언트 훅 fetch(`'use client'` + TanStack Query)**: 훅 호출 자체가 로직이므로 `page.tsx`는 route params만 넘기고, 훅 호출은 Container 내부에서 한다.
  ```tsx
  // page.tsx — route params만 전달
  export default function WishDetailPage({ params }: { params: { wishId: string } }) {
    return <WishDetailContainer wishId={params.wishId} />;
  }

  // _components/WishDetailContainer.tsx — 훅 호출은 여기서
  export default function WishDetailContainer({ wishId }: { wishId: string }) {
    const { data: wish } = useWishQuery(wishId);
    // ...
  }
  ```

Container 로직이 길어지면 **기존 규칙 그대로** 같은 폴더 `helpers.ts`로 순수 함수를 추출한다. 즉 `helpers.ts` 추출 규칙 자체는 유지하고, 추출 대상 파일이 `page.tsx`에서 `Container.tsx`로 바뀌는 것뿐이다.

## 근거

- Next.js App Router 관례상 `page.tsx`는 라우팅 책임만 지는 게 자연스럽고, 로직·마크업을 컴포넌트로 넘기면 co-location(`_components/`)으로 찾기도 쉬워진다.
- "페이지가 비대해지는 문제"가 "Container가 비대해지는 문제"로 자리만 옮기는 것을 막기 위해, `helpers.ts` 추출 규칙을 그대로 승계해 Container에도 적용한다.
- 서버 fetch와 클라이언트 훅 fetch를 구분한 이유: 전자는 "서버 데이터 Fetching"이 `page.tsx`에 허용되는 로직이라 자연스럽게 `page.tsx`에서 일어나지만, 후자는 TanStack Query 훅 호출 자체가 비즈니스 로직에 해당해 `page.tsx`에 두면 금지 항목(API 호출 로직)을 어기게 된다.

## 버린 대안

- **helpers.ts 추출만으로 계속 버티기**: 순수 함수만 뽑을 수 있어 JSX·상태는 여전히 page.tsx에 남는다는 근본 문제가 해결되지 않음.
- **Container 도입 없이 `return` 전체를 통째로 하위 컴포넌트로 위임**: 극단적으로 모든 JSX를 다 옮기면 "페이지 틀"이라는 개념 자체가 사라져 레이아웃 뼈대를 찾기 어려워짐 — 그래서 최상위 wrapper 정도는 page.tsx에 남기는 절충안을 택함.

## 영향

- 새 페이지를 만들 때는 `page.tsx` 작성 전에 위 표를 기준으로 어떤 로직이 `page.tsx`에 남을 수 있는지 먼저 판단한다.
- 기존 페이지 마이그레이션은 전면 일괄 적용이 아니라, 해당 도메인을 건드릴 때 점진적으로 적용한다.
- `.claude/rules/code_style.md`의 `app/` 설명(현재 41번째 줄 "URL·route configuration만 관리, UI·비즈니스 로직 작성 금지")에 `_components/{Domain}Container.tsx` 패턴을 명시적으로 추가해야 한다 — 실제 코드 반영 시점에 함께 수정.
- 관련 결정: [widgets 폴더를 해체하고 사용 범위별로 재배치한다](widgets_folder_removed.md) — Container가 로직을 갖게 되면서 widgets의 "로직 없음" 제약도 함께 재검토됨.
