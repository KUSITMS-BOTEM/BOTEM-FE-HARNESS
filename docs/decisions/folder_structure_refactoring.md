# 폴더 구조 리팩토링 — Container 패턴 / widgets 해체 / mock 분리 / lib+providers 통합

> 작성일: 2026-11-10

## 맥락

기존 폴더 구조에 세 가지 문제가 있었다.

1. **page.tsx에 애매한 길이의 로직**: `page.tsx`에 상태·이벤트 핸들러·데이터 가공 로직이 섞여 들어가면서 40~60줄을 넘는 페이지가 늘었다(`src/app/auth/payout-account/page.tsx` 155줄, `src/app/(afterLogin)/wish/[wishId]/page.tsx` 119줄 등). 기존 규칙("길어지면 같은 폴더 `helpers.ts`로 추출")은 순수 함수만 뽑을 수 있어 JSX·상태는 그대로 남는다는 한계가 있었다.
2. **widgets의 역할 비일관성**: `src/widgets/{domain}/`는 "로직을 갖지 않는 마스터 컴포넌트"로 설명됐지만, 실제로는 순수 조합(`WishCard.tsx`)과 로직 보유(`AddWishBottomSheet.tsx` 216줄, `useState` 6개) 컴포넌트가 혼재했고, 로직이 길어지면 똑같이 `helpers.ts`로 빼는 관행이 있었다 — 결국 page.tsx 문제와 본질이 같았다. 게다가 최상위 `src/widgets/`에 있어 실제 사용 페이지와 co-location이 안 됐다.
3. **handlers.ts 비대화**: `src/mocks/handlers.ts` 하나에 모든 도메인의 MSW mock(조사 시점 95줄, 7개 핸들러)이 누적됐다. `src/apis/`·`src/hooks/`는 이미 도메인·API 단위로 파일이 쪼개져 있는데 mock만 비대칭적으로 한 파일에 몰려 있었고, `.claude/skills/api-connect/SKILL.md`도 계속 `handlers.ts`에 append하도록만 지시하고 있어 도메인·API가 늘수록 검색성이 떨어질 리스크가 있었다.
4. **lib/providers의 폴더 개수 부담**: `src/` 최상위에 16개 폴더가 있고, 그중 `lib`(1개 파일), `providers`(3개 파일)처럼 소형 폴더가 많아 "폴더가 너무 많다"는 체감으로 이어졌다. 조사 결과 `lib`↔`providers` 경계 자체가 깨진 건 아니었지만(`queryClient.ts`는 lib, 그걸 감싸는 JSX는 providers — 문서와 일치), `queryClient.ts` 1개 파일 때문에 폴더를 따로 두는 건 과했고, `MswInit.tsx`는 Context를 만들지 않는 "부트스트랩 컴포넌트"인데 `providers`라는 이름이 주는 기대와 결이 달랐다.

## 결정 1 — page.tsx의 로직·마크업을 Container 컴포넌트로 분리한다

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

Container 로직이 길어지면 **기존 규칙 그대로** 같은 폴더 `helpers.ts`로 순수 함수를 추출한다. 추출 규칙 자체는 유지하고, 추출 대상 파일이 `page.tsx`에서 `Container.tsx`로 바뀌는 것뿐이다.

**근거**: Next.js 관례상 `page.tsx`는 라우팅 책임만 지는 게 자연스럽고, co-location(`_components/`)으로 찾기도 쉬워진다. 서버 fetch와 클라이언트 훅 fetch를 구분한 이유는, 전자는 "서버 데이터 Fetching"이 `page.tsx`에 허용되는 로직이지만, 후자(TanStack Query 훅 호출)는 사실상 API 호출 로직이라 금지 항목에 해당하기 때문이다.

**버린 대안**: helpers.ts 추출만으로 버티는 방식(JSX·상태 문제가 그대로 남음), `return` 전체를 하위 컴포넌트로 완전히 위임하는 방식(페이지 틀 개념 자체가 사라짐).

## 결정 2 — widgets 폴더를 없애고 사용 범위별로 재배치한다

`src/widgets/`를 전부 없애고, 사용 범위에 따라 재배치한다.

| 사용 범위 | 배치 위치 |
|---|---|
| 1개 페이지에서만 사용 | 그 페이지의 `_components/` |
| 같은 도메인의 여러 페이지가 공유 | 그 라우트들의 가장 가까운 공통 상위 세그먼트의 `_components/` |
| 로직 없이 여러 도메인에서 범용으로 쓰는 순수 조합 | `src/components/`로 승격 |

`_components/` 안의 컴포넌트는 로직을 가질 수 있다 — widgets의 "로직 없음" 제약은 폐지한다. 로직이 길어지면 결정 1과 동일하게 같은 폴더 `helpers.ts`로 추출한다.

조사 결과 현재 `widgets/main`, `widgets/payout-account`는 모두 정확히 1개 페이지에서만 import되고 있어, 지금은 전부 표의 1번째 유형에 해당한다. 2번째 유형(도메인 내 공유)은 향후 같은 도메인에 페이지가 늘어날 때 적용되는 규칙이다.

**근거**: widgets와 Container는 "도메인 전용 로직+마크업 보유 컴포넌트"라는 점에서 같은 성격이라, 하나의 `_components/` + `helpers.ts` 규칙으로 통일하면 일관성이 생긴다. 공유 범위가 넓어질수록 더 상위(공통 라우트 → `src/components/`)로 끌어올리는 건 Next.js의 일반적인 co-location 관례를 따른 것이다.

**버린 대안**: widgets 폴더를 유지하고 `_components/`는 Container 전용으로만 신설(기존 비일관성이 남음), 무조건 전부 페이지별 `_components/`로 흡수하고 공유 규칙 없이 두기(향후 공유 시 되돌릴 비용 발생), 공유 시 `src/components/`로 승격(도메인 로직이 범용 공통 컴포넌트 경계를 무너뜨림).

## 결정 3 — MSW 핸들러를 handlers.ts 한 파일에 모으지 않고 도메인별로 분리한다

MSW 핸들러 정의를 도메인별로 분리해 `src/apis/{domain}/{domain}Service.msw.ts`에 둔다. `src/mocks/handlers.ts`는 각 도메인 핸들러 배열을 import해 합치는 **aggregator로만** 남긴다.

```ts
// src/apis/wish/wishService.msw.ts
export const wishHandlers = [
  http.get('*/wishes/:wishId', ...),
];

// src/mocks/handlers.ts
import { authHandlers } from '@/apis/auth/authService.msw';
import { userHandlers } from '@/apis/user/userService.msw';
import { wishHandlers } from '@/apis/wish/wishService.msw';

export const handlers = [...authHandlers, ...userHandlers, ...wishHandlers];
```

확장자는 `.msw.ts`로 확정한다(`.mock.ts`가 아니다) — 내용이 "MSW 라이브러리 전용 `http.{method}` 핸들러 정의"이기 때문에 라이브러리 결합을 파일명에 명시하는 쪽이 더 정확하고, 나중에 MSW를 교체해도 파일명만 보고 교체 대상을 식별할 수 있다.

`.claude/skills/api-connect/SKILL.md`의 mock 작성 단계도 "`{domain}Service.msw.ts`에 핸들러 추가 → `handlers.ts`에서 import해 합치기"로 수정한다.

**근거**: `apis/`·`hooks/`와 동일하게 "도메인별 파일 분리" 원칙을 mock에도 적용해 레이어 간 비대칭을 없앤다. 서비스 파일과 같은 폴더에 두면 API 수정 시 mock 누락을 줄인다. `handlers.ts`를 완전히 없애지 않는 이유는 MSW의 `setupServer`/`setupWorker`가 단일 핸들러 배열을 요구하기 때문.

**버린 대안**: `src/mocks/{domain}.ts`(서비스 코드와 분리되어 변경 시 누락 위험), `src/apis/{domain}/mocks/{domain}Handlers.ts`(도메인 폴더 깊이가 불필요하게 늘어남), `.mock.ts` 확장자(데이터 목으로 오인될 수 있어 `.msw.ts`보다 부정확).

## 결정 4 — providers 폴더를 없애고 lib로 통합한다

`src/providers/` 폴더를 없애고, 안의 `QueryProvider.tsx`·`MswProvider.tsx`·`MswInit.tsx`를 `src/lib/`로 옮긴다. `lib/`의 정의를 "특정 도메인에 속하지 않는 앱 전역 설정값·인스턴스"에서 **"+ 이를 사용하는 `'use client'` wrapper/초기화 컴포넌트"까지 포함**하도록 넓힌다.

`app/layout.tsx` 등에서의 import 경로를 `@/providers/...` → `@/lib/...`로 바꾸는 것 외에 파일명·역할은 유지한다. `queryClient.ts`(설정 인스턴스)와 `QueryProvider.tsx`(JSX wrapper)는 같은 폴더 안에서 파일명으로 구분한다.

`utils/`, 그리고 `store`·`constants`·`mocks`·`types` 등 다른 소형 폴더는 이번 범위에서 제외(현행 유지) — 조사에서 경계 혼란 사례가 나오지 않았고, 역할이 분명하다.

**근거**: `queryClient.ts` 1개 파일 때문에 최상위 폴더를 따로 두는 건 과한 분리였다. "설정 vs JSX" 구분을 폴더 단위가 아니라 파일명 단위로 유지하면 폴더 개수는 줄이면서도 구분 정보는 보존된다. `lib`라는 더 넓은 이름 아래 두면 `MswInit.tsx`(Context를 안 만드는 컴포넌트)의 역할 불일치도 자연스럽게 해소된다.

**버린 대안**: 반대 방향(`lib`를 없애고 `providers`로 통합) — 앞으로 React 컴포넌트가 아닌 전역 설정 파일이 더 늘어날 수 있어 `lib`라는 범용적인 이름을 유지하는 쪽을 선택. `lib`·`utils`·`providers` 세 폴더를 전부 통합 — `utils`는 이미 16개 파일로 그 자체로 충분히 크고 역할이 분명해 제외. `store`·`constants`·`mocks`·`types`까지 함께 재검토 — 구체적 불편 사례가 없어 근거 없이 구조를 바꾸는 것은 보류.

## 영향 (공통)

- 구현은 전면 일괄이 아니라 아래 순서로 점진 진행한다(다음 세션에서 재확인).
  1. 컨벤션 문서(`code_style.md`, `api-connect` 스킬) 먼저 갱신
  2. `lib`+`providers` 통합 (영향 범위 작고 독립적)
  3. mock 분리 (auth/user/wish 3개 도메인뿐)
  4. widgets 해체 + Container 패턴 도입은 도메인 단위로 점진 적용
- `.claude/rules/code_style.md` 수정 대상(실제 코드 반영 시점에 함께 수정):
  - 의존성 방향: `app → widgets → hooks → apis → Backend` → `app → hooks → apis → Backend`
  - `app/` 설명에 `_components/{Domain}Container.tsx` 패턴 추가
  - `widgets/` 항목 삭제
  - `lib/` 설명을 통합본으로 교체, `providers/` 항목 삭제
  - 의존성 금지 목록에서 `widgets` 관련 항목을 `app(_components)` 기준으로 교체
- `.claude/skills/api-connect/SKILL.md`의 mock 작성 단계를 `{domain}Service.msw.ts` 기준으로 수정.
- 검증: 각 단계 후 `pnpm build` / `pnpm test` / `pnpm lint` 통과 확인. import 경로 변경은 TypeScript 컴파일 에러로 누락이 즉시 드러난다. widgets 해체 시 기존 `__tests__`가 새 위치에서도 통과하는지 확인.
