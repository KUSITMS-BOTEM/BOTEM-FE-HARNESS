# 폴더 구조 리팩토링 — widgets Container 패턴 / utils 도메인 분리 / mock 분리 / lib+providers 통합

> 작성일: 2026-11-10
> 수정일: 2026-11-11 — 결정 1·2 번복(widgets 해체 → widgets 유지 + 도메인 폴더), 결정 5 신설. 결정 3·4는 변경 없음. 번복 경위는 하단 「번복 이력」 참고.

## 맥락

기존 폴더 구조에 네 가지 문제가 있었다.

1. **page.tsx에 애매한 길이의 로직**: `page.tsx`에 상태·이벤트 핸들러·데이터 가공 로직이 섞여 들어가면서 40~60줄을 넘는 페이지가 늘었다(`src/app/auth/payout-account/page.tsx` 155줄, `src/app/(afterLogin)/wish/[wishId]/page.tsx` 119줄 등). 기존 규칙("길어지면 같은 폴더 `helpers.ts`로 추출")은 순수 함수만 뽑을 수 있어 JSX·상태는 그대로 남는다는 한계가 있었다.
2. **widgets의 역할 비일관성**: `src/widgets/{domain}/`는 "로직을 갖지 않는 마스터 컴포넌트"로 설명됐지만, 실제로는 순수 조합(`WishCard.tsx`)과 로직 보유(`AddWishBottomSheet.tsx` 216줄, `useState` 6개) 컴포넌트가 혼재했고, 로직이 길어지면 똑같이 `helpers.ts`로 빼는 관행이 있었다 — 결국 page.tsx 문제와 본질이 같았다.
3. **handlers.ts 비대화**: `src/mocks/handlers.ts` 하나에 모든 도메인의 MSW mock(조사 시점 95줄, 7개 핸들러)이 누적됐다. `src/apis/`·`src/hooks/`는 이미 도메인·API 단위로 파일이 쪼개져 있는데 mock만 비대칭적으로 한 파일에 몰려 있었고, `.claude/skills/api-connect/SKILL.md`도 계속 `handlers.ts`에 append하도록만 지시하고 있어 도메인·API가 늘수록 검색성이 떨어질 리스크가 있었다.
4. **lib/providers의 폴더 개수 부담**: `src/` 최상위에 16개 폴더가 있고, 그중 `lib`(1개 파일), `providers`(3개 파일)처럼 소형 폴더가 많아 "폴더가 너무 많다"는 체감으로 이어졌다. 조사 결과 `lib`↔`providers` 경계 자체가 깨진 건 아니었지만(`queryClient.ts`는 lib, 그걸 감싸는 JSX는 providers — 문서와 일치), `queryClient.ts` 1개 파일 때문에 폴더를 따로 두는 건 과했고, `MswInit.tsx`는 Context를 만들지 않는 "부트스트랩 컴포넌트"인데 `providers`라는 이름이 주는 기대와 결이 달랐다.

## 결정 1 — page.tsx의 로직·마크업을 `widgets/{domain}/{PageName}Container.tsx`로 분리한다

`page.tsx`는 **라우팅 진입점**으로만 쓰고, 상태·이벤트 핸들러·JSX는 모두 `src/widgets/{domain}/{PageName}Container.tsx`로 옮긴다. `page.tsx`는 Container 한 줄만 렌더한다(Header·main 같은 레이아웃 틀도 Container 안에 둔다). `page.tsx`에 남겨도 되는 건 아래 표의 ✅ 항목뿐이다.

| 로직                 | page.tsx 작성 | 이유                                      |
| -------------------- | ------------- | ----------------------------------------- |
| 컴포넌트 조합        | ✅            | 페이지 구성의 역할 (Container 렌더)       |
| Metadata 설정        | ✅            | Next.js 페이지 고유 기능                  |
| 서버 데이터 Fetching | ✅            | Server Component의 장점                   |
| 인증 및 권한 검사    | ✅            | 페이지 진입 단계에서 처리 가능            |
| Redirect / NotFound  | ✅            | Next.js 페이지 제어 기능                  |
| 복잡한 상태 관리     | ❌            | Container 또는 별도 Hook으로 분리         |
| 이벤트 핸들러        | ❌            | Container로 분리                          |
| 비즈니스 로직        | ❌            | 별도 Hook 또는 `utils/{domain}/`으로 분리 |
| API 호출 로직        | ❌            | API 함수나 Query Hook으로 분리            |

예시 (`src/app/auth/payout-account/page.tsx`):

```tsx
import PayoutAccountContainer from "@/widgets/payout-account/PayoutAccountContainer";

export default function PayoutAccountPage() {
  return <PayoutAccountContainer />;
}
```

`"use client"`는 page.tsx가 아니라 Container로 이동한다. page는 서버 컴포넌트가 되어 metadata 등을 둘 수 있다.

데이터를 넘기는 방식은 fetch 주체에 따라 다르다.

- **서버 컴포넌트(서버에서 직접 fetch)**: `page.tsx`가 fetch한 결과를 `initialData` 같은 props로 Container에 내려준다.
  ```tsx
  import { getDashboard } from "@/apis/dashboard";
  import DashboardContainer from "@/widgets/dashboard/DashboardContainer";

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

  // widgets/wish/WishDetailContainer.tsx — 훅 호출은 여기서
  export default function WishDetailContainer({ wishId }: { wishId: string }) {
    const { data: wish } = useWishQuery(wishId);
    // ...
  }
  ```

### Container 네이밍·배치 규칙

- 파일명은 **`{PageName}Container.tsx`** (PascalCase, 컴포넌트 규칙). 도메인이 아니라 **페이지 이름** 기준이다 — 한 도메인에 페이지가 여럿이기 때문이다. 예: `PayoutAccountContainer`, `WishDetailContainer`, `RecommendedWishContainer`, `WishRequestContainer`.
- page.tsx가 렌더하는 최상위 컴포넌트에만 `Container`를 붙인다. 한 페이지당 하나이며, 하위 컴포넌트에는 붙이지 않는다.
- **기본 배치(A)**: 도메인 폴더 최상단에 하위 컴포넌트와 함께 둔다 — `widgets/{domain}/{PageName}Container.tsx`. `*Container.tsx` 접미사로 파일 검색에서 구분한다.
- **전환 기준(C)**: 한 도메인 폴더의 파일이 많아져(대략 10개 초과) Container를 찾기 어려워지면, 하위 UI 컴포넌트를 `widgets/{domain}/components/`로 내린다. 현재 파일이 많은 `home`(구 `main`)은 처음부터 C 형태로 시작할 수 있다.

Container 로직이 길어져 순수 함수를 뽑아야 할 때는 `helpers.ts`가 아니라 `utils/{domain}/`으로 추출한다(결정 5).

**근거**: Next.js 관례상 `page.tsx`는 라우팅 책임만 지는 게 자연스럽다. 서버 fetch와 클라이언트 훅 fetch를 구분한 이유는, 전자는 "서버 데이터 Fetching"이 `page.tsx`에 허용되는 로직이지만, 후자(TanStack Query 훅 호출)는 사실상 API 호출 로직이라 금지 항목에 해당하기 때문이다. Container를 `_components/`가 아니라 `widgets/`에 두는 이유는 결정 2 참고.

**버린 대안**: helpers.ts 추출만으로 버티는 방식(JSX·상태 문제가 그대로 남음), 페이지 틀(최상위 wrapper)을 page.tsx에 남기는 방식(page를 순수 라우팅 진입점으로 통일하는 쪽을 선택), `containers/` 하위 폴더에 Container를 모으는 방식(도메인당 페이지 수가 적어 폴더에 파일이 1~3개뿐이고 진입점이 한 칸 안쪽에 숨음. 이름 접미사로 충분히 구분되며, 필요 시 C로 전환), Container 대신 `Screen`/`View`/`PageClient` 명칭(`View`는 "로직 없는 표현 컴포넌트"로 오해, `Screen`은 이 프로젝트에서 낯섦).

## 결정 2 — widgets를 유지하고 도메인 폴더로 구성한다 (로직 보유 허용)

`src/widgets/`를 해체하지 않고 유지한다. 내부는 **백엔드 swagger 도메인 기준 폴더(kebab-case)**로 나누고, 해당 도메인의 컴포넌트를 모은다. 페이지는 필요한 도메인의 컴포넌트를 import해서 쓴다.

- 도메인 목록: `auth`, `home`, `payout-account`, `product-request`, `recommended-product`, `user`, `wish` (swagger에 맞춰 확장). 백엔드 리소스 명명을 따르는 기존 타입 규칙(`src/types/{백엔드 리소스}/`)과 같은 방향이다.
- 기존 `widgets/main`은 `widgets/home`으로 개명한다.
- widgets의 **"로직 없음" 제약은 폐지**한다. widget(특히 Container)은 상태·핸들러·훅을 가질 수 있다. 로직이 길어지면 순수 함수를 `utils/{domain}/`으로 추출한다(결정 5).
- 여러 도메인에서 범용으로 쓰는 로직 없는 순수 UI는 기존대로 `src/components/`에 둔다. `widgets/common`은 만들지 않는다(`components/`와 역할이 겹침).
- 의존성 방향은 `app → widgets → hooks → apis → Backend`로 **유지**한다.

**근거**: 페이지 간에 공유되는 컴포넌트가 많아, `_components/`를 라우트 세그먼트에 co-location하면 공유 범위가 넓어질수록 폴더가 상위 세그먼트로 끌려 올라가 페이지 경로와 멀어진다(예: `wish/recommended`와 `auth/payout-account`가 함께 쓰는 컴포넌트는 `src/app/_components/`까지 올라감). 도메인 폴더에 모으면 페이지가 어디에 있든 도메인 컴포넌트를 그냥 가져다 쓰면 되어 관리가 단순하다. widget과 Container가 "도메인 전용 로직+마크업 보유 컴포넌트"라는 같은 성격이라는 점은 그대로이므로, "로직 없음" 제약만 폐지해 일관성을 확보한다.

**버린 대안**: `_components/`에 Container와 widget을 co-location(공유 컴포넌트 경로가 과도하게 상위로 올라감 — 기존 결정 1·2), 공유 시에만 `src/components/`로 승격(도메인 로직이 범용 공통 컴포넌트 경계를 무너뜨림), `widgets/common`에 범용 함수 보관(widgets는 컴포넌트 계층이라 `utils → widgets` 의존 방향 충돌 + `components/`와 역할 중복).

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

실제 적용 시점의 도메인은 `auth`, `user`, `wish`, `product-request`, `recommended-product` 5개다(`apis/` 폴더명 기준. 적용 당시에는 `productRequest`·`recommendedProduct`였으나 결정 6에서 kebab-case로 통일했다). 여러 도메인이 함께 쓰는 mock 데이터·헬퍼(로그인 쿠키 흉내, 추천 상품 목 데이터)는 도메인 `.msw.ts` 간 교차 import를 피하려고 `src/mocks/`에 둔다(`mockAuthCookies.ts`, `mockRecommendedProducts.ts`). e2e가 쓰는 `EXISTING_USER_KAKAO_CODE` 등은 해당 도메인 `.msw.ts`에서 export한다.

확장자는 `.msw.ts`로 확정한다(`.mock.ts`가 아니다) — 내용이 "MSW 라이브러리 전용 `http.{method}` 핸들러 정의"이기 때문에 라이브러리 결합을 파일명에 명시하는 쪽이 더 정확하고, 나중에 MSW를 교체해도 파일명만 보고 교체 대상을 식별할 수 있다.

`.claude/skills/api-connect/SKILL.md`의 mock 작성 단계도 "`{domain}Service.msw.ts`에 핸들러 추가 → `handlers.ts`에서 import해 합치기"로 수정한다.

**근거**: `apis/`·`hooks/`와 동일하게 "도메인별 파일 분리" 원칙을 mock에도 적용해 레이어 간 비대칭을 없앤다. 서비스 파일과 같은 폴더에 두면 API 수정 시 mock 누락을 줄인다. `handlers.ts`를 완전히 없애지 않는 이유는 MSW의 `setupServer`/`setupWorker`가 단일 핸들러 배열을 요구하기 때문.

**버린 대안**: `src/mocks/{domain}.ts`(서비스 코드와 분리되어 변경 시 누락 위험), `src/apis/{domain}/mocks/{domain}Handlers.ts`(도메인 폴더 깊이가 불필요하게 늘어남), `.mock.ts` 확장자(데이터 목으로 오인될 수 있어 `.msw.ts`보다 부정확).

## 결정 4 — providers 폴더를 없애고 lib로 통합한다

`src/providers/` 폴더를 없애고, 안의 `QueryProvider.tsx`·`MswProvider.tsx`·`MswInit.tsx`를 `src/lib/`로 옮긴다. `lib/`의 정의를 "특정 도메인에 속하지 않는 앱 전역 설정값·인스턴스"에서 **"+ 이를 사용하는 `'use client'` wrapper/초기화 컴포넌트"까지 포함**하도록 넓힌다.

`app/layout.tsx` 등에서의 import 경로를 `@/providers/...` → `@/lib/...`로 바꾸는 것 외에 파일명·역할은 유지한다. `queryClient.ts`(설정 인스턴스)와 `QueryProvider.tsx`(JSX wrapper)는 같은 폴더 안에서 파일명으로 구분한다. `lib/`에 파일이 많아져(대략 8~10개 초과) 설정과 Provider를 구분하기 어려워지면, 그때 컴포넌트를 `lib/providers/`로 분리한다.

`store`·`constants`·`mocks`·`types` 등 다른 소형 폴더는 이번 범위에서 제외(현행 유지) — 조사에서 경계 혼란 사례가 나오지 않았고, 역할이 분명하다. (`utils/`는 결정 5에서 도메인 폴더 구조로 별도 정리한다.)

**근거**: `queryClient.ts` 1개 파일 때문에 최상위 폴더를 따로 두는 건 과한 분리였다. "설정 vs JSX" 구분을 폴더 단위가 아니라 파일명 단위로 유지하면 폴더 개수는 줄이면서도 구분 정보는 보존된다. `lib`라는 더 넓은 이름 아래 두면 `MswInit.tsx`(Context를 안 만드는 컴포넌트)의 역할 불일치도 자연스럽게 해소된다.

**버린 대안**: 처음부터 `lib/providers/` 하위 폴더로 통합(현재 `lib/`가 5개 파일뿐이라 폴더 한 겹의 이득이 작음 — 기준 초과 시 전환), 반대 방향(`lib`를 없애고 `providers`로 통합) — 앞으로 React 컴포넌트가 아닌 전역 설정 파일이 더 늘어날 수 있어 `lib`라는 범용적인 이름을 유지하는 쪽을 선택. `lib`·`utils`·`providers` 세 폴더를 전부 통합 — `utils`는 역할이 분명해 제외. `store`·`constants`·`mocks`·`types`까지 함께 재검토 — 구체적 불편 사례가 없어 근거 없이 구조를 바꾸는 것은 보류.

## 결정 5 — `helpers.ts`를 없애고 순수 함수는 `utils/{domain}/`에 둔다

페이지·widget 옆의 `helpers.ts`는 만들지 않는다. 추출한 순수 함수는 아래 위치에 둔다.

| 함수의 성격                           | 위치                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| 특정 도메인에서만 쓰는 순수 함수      | `src/utils/{domain}/` (예: `utils/payout-account/resolveClipboardPasteAction.ts`) |
| 어느 도메인에서도 쓰는 범용 순수 함수 | `src/utils/` 직속                                                                 |

- 도메인 폴더명은 widgets와 같은 **kebab-case**, 파일명은 기존대로 camelCase.
- 테스트는 대상 파일과 같은 폴더의 `__tests__/`에 둔다(예: `utils/payout-account/__tests__/`).
- `{domain}Storage.ts`(예: `wishPromptStorage.ts`)처럼 이미 `utils/`에 있는 도메인 종속 파일도 해당 도메인 폴더로 옮긴다. 이에 따라 `utils/`의 정의가 "도메인에 종속되지 않는 공통 순수 함수"에서 **"도메인 폴더 + 직속(범용)"**으로 바뀌고, [utils_storage_helper_exception.md](utils_storage_helper_exception.md)의 Storage 헬퍼 예외(순수 함수가 아니어도 허용)는 유지하되 "도메인 종속 파일은 `utils/`에 둘 수 없다"는 전제 부분을 갱신한다.
- 범용 함수를 `widgets/common`에 두지 않는다(결정 2).

**근거**: `apis/{domain}`, `types/{domain}`, `hooks/*/{domain}`과 같은 "도메인 폴더 + 직속(공통)" 규칙으로 맞추면 레이어 간 일관성이 생긴다. 이미 `utils/`에 도메인 종속 파일(`wishPromptStorage.ts` 등)이 섞여 있어 기존 "도메인 비종속" 정의가 현실과 어긋나 있었다. `helpers.ts` 제거는 Container에 로직이 모이는 구조에서 페이지 옆 파일을 늘리지 않기 위함이다.

**버린 대안**: `widgets/{domain}/helpers.ts` 유지(위치만 이동 — 이번에 제거 목표와 어긋남), 컴포넌트 파일에 인라인(테스트하려면 export 필요하고 파일이 길어짐), 커스텀 훅으로 흡수(순수 함수 단위 테스트가 어려워지고 상태 없는 함수까지 훅이 됨. 필요한 경우에 한해 개별 판단).

## 결정 6 — 도메인 폴더명은 모든 레이어에서 kebab-case로 통일한다

`widgets/`·`utils/`는 kebab-case(`product-request`)인데 `apis/`·`hooks/`·`types/`는 camelCase(`productRequest`)라 같은 도메인의 표기가 레이어마다 달랐다. 두 단어 이상인 도메인 폴더를 전부 kebab-case로 통일한다.

| 이전                                               | 이후                                                 |
| -------------------------------------------------- | ---------------------------------------------------- |
| `apis/productRequest`, `apis/recommendedProduct`   | `apis/product-request`, `apis/recommended-product`   |
| `hooks/mutations/productRequest`                   | `hooks/mutations/product-request`                    |
| `hooks/queries/recommendedProduct`                 | `hooks/queries/recommended-product`                  |
| `types/productRequest`, `types/recommendedProduct` | `types/product-request`, `types/recommended-product` |

- 파일명은 그대로 camelCase다(`productRequestService.ts`, `useRecommendedProductQuery.ts`). 폴더만 바뀐다.
- 한 단어 도메인(`auth`, `wish`, `user`, `home`)은 영향이 없다.
- `types/`의 "백엔드 리소스명을 따른다"는 규칙은 이름(어휘)에 대한 것이고, 폴더 표기는 kebab-case로 변환해 쓴다.

**근거**: 프런트엔드에서 디렉터리명은 kebab-case, 컴포넌트 파일만 PascalCase로 두는 방식이 일반적이다. 대소문자를 구분하지 않는 Windows·macOS와 Linux CI 사이에서 camelCase 폴더는 이름 변경이 git에 안 잡히거나 CI에서만 경로 에러가 나는 문제가 있고, Next.js 라우트 폴더도 kebab-case라 표기가 맞는다.

**버린 대안**: camelCase로 통일(위 대소문자 문제가 남고 이미 kebab-case인 `widgets`·`utils`·라우트 폴더까지 바꿔야 함).

## 미확정

- 도메인 간 widget import 허용 여부(`widgets/{a}` → `widgets/{b}`) — 규칙을 정하지 않았다. 필요해지는 시점에 결정한다.
- `utils/` 기존 파일의 도메인 분류 목록 — 구현 단계에서 파일별로 판단한다.

## 영향 (공통)

- 구현은 전면 일괄이 아니라 아래 순서로 점진 진행한다.
  1. 컨벤션 문서(`code_style.md`, `api-connect` 스킬, `utils_storage_helper_exception.md`) 먼저 갱신
  2. `lib`+`providers` 통합 (영향 범위 작고 독립적)
  3. mock 분리 (auth/user/wish 3개 도메인뿐)
  4. Container 패턴 + `utils/{domain}/` 분리는 도메인 단위로 점진 적용 (`payout-account` 파일럿 → `widgets/main`을 `widgets/home`으로 개명 → 나머지)
- `.claude/rules/code_style.md` 수정 대상(실제 코드 반영 시점에 함께 수정):
  - 의존성 방향 `app → widgets → hooks → apis → Backend`는 유지
  - `app/` 설명: page.tsx는 라우팅 진입점이며 Container 한 줄만 렌더 (기존 "UI·비즈니스 로직 작성 금지"와 정합)
  - `widgets/` 설명: "로직을 갖지 않는" 문구 삭제, 도메인(kebab-case) 폴더 구성 + `{PageName}Container.tsx` 네이밍 + A→C 전환 기준 추가
  - `utils/` 설명: "도메인 폴더 + 직속(범용)" 구조로 교체
  - 함수 길이 규칙의 "같은 폴더 `helpers.ts`로 추출" → "`utils/{domain}/`으로 추출"
  - `lib/` 설명을 통합본으로 교체, `providers/` 항목 삭제
- `.claude/skills/api-connect/SKILL.md`의 mock 작성 단계를 `{domain}Service.msw.ts` 기준으로 수정.
- CLAUDE.md의 자동 리뷰 게이트는 `src/widgets/`를 이미 포함하고 있어 변경 불필요. 다만 `utils/{domain}/` 하위도 `src/utils/` 아래라 기존 게이트에 그대로 포함된다.
- 검증: 각 단계 후 `pnpm build` / `pnpm test` / `pnpm lint` 통과 확인. import 경로 변경은 TypeScript 컴파일 에러로 누락이 즉시 드러난다. 이동한 `__tests__`가 새 위치에서도 통과하는지 확인.

## 번복 이력

2026-11-10 최초 결정은 결정 1(Container를 라우트 세그먼트의 `_components/`에 co-location), 결정 2(`src/widgets/` 해체 후 사용 범위별로 `_components/` 또는 `src/components/`로 재배치)였다. 2026-11-11 구현 착수 전에 다음 이유로 번복했다.

- 작업해 보니 여러 페이지가 같이 쓰는 컴포넌트가 많았다. `_components/` 규칙을 따르면 공유 범위만큼 상위 세그먼트로 올라가(예: `src/app/_components/`) 페이지 경로와 멀어지고, 같은 도메인 컴포넌트를 찾는 곳이 흩어진다.
- widgets를 도메인 폴더로 유지하면 공유 여부와 무관하게 "도메인 컴포넌트는 `widgets/{domain}/`"라는 한 가지 규칙으로 관리된다.
- 대신 `helpers.ts` 제거와 순수 함수 위치(결정 5)를 새로 정했다. 결정 3·4는 영향이 없어 그대로 진행한다.
