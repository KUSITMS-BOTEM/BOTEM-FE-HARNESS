# 폴더 구조 리팩토링 — widgets Container 패턴 / utils 도메인 분리 / mock 분리 / lib+providers 통합

> 작성일: 2026-11-10
> 수정일: 2026-11-11 — 결정 1·2 번복(widgets 해체 → widgets 유지 + 도메인 폴더), 결정 5 신설. 번복 경위는 하단 「번복 이력」 참고.

결과 구조와 사용법(예시 코드, 배치 표, 네이밍)은 [folder_structure_guide.md](../folder_structure_guide.md)에 있다. 이 문서는 핵심 결정과 버린 대안만 남긴다. 규칙의 원문은 [code_style.md](../../.claude/rules/code_style.md).

## 맥락

기존 폴더 구조에 네 가지 문제가 있었다.

1. `page.tsx`에 상태·핸들러·데이터 가공이 섞여 40~60줄을 넘는 페이지가 늘었다(`payout-account/page.tsx` 155줄 등). "길어지면 `helpers.ts`로 추출" 규칙은 순수 함수만 뽑을 수 있어 JSX·상태는 남는다.
2. `widgets/`가 "로직 없는 마스터 컴포넌트"로 설명됐지만 실제로는 순수 조합(`WishCard`)과 로직 보유(`AddWishBottomSheet` 216줄, `useState` 6개)가 섞여 있었다.
3. `src/mocks/handlers.ts` 하나에 모든 도메인의 MSW mock이 쌓였다. `apis/`·`hooks/`는 도메인별로 쪼개져 있는데 mock만 비대칭이었고, `api-connect` 스킬도 `handlers.ts`에 계속 append하라고 지시했다.
4. `src/`에 폴더가 16개이고 `lib`(1개 파일)·`providers`(3개 파일) 같은 소형 폴더가 많았다. `MswInit.tsx`는 Context를 만들지 않는데 `providers`라는 이름과 결이 달랐다.

## 결정 1 — page.tsx의 로직·마크업을 `widgets/{domain}/{PageName}Container.tsx`로 분리한다

`page.tsx`는 라우팅 진입점이다. 상태·핸들러·JSX는 Container로 옮기고 page는 Container 한 줄만 렌더한다. page에 남겨도 되는 것은 컴포넌트 조합, Metadata, 서버 데이터 fetching, 인증·권한 검사, redirect/notFound뿐이다. 서버 fetch 결과는 `initialData` props로 내리고, 클라이언트 훅(TanStack Query) fetch는 route params만 넘긴 뒤 Container 안에서 호출한다. `"use client"`는 Container로 이동한다.

- 파일명은 도메인이 아니라 **페이지 이름** 기준 `{PageName}Container.tsx`다. 한 페이지당 하나, 하위 컴포넌트에는 붙이지 않는다.
- 기본은 도메인 폴더 최상단에 두고, 파일이 대략 10개를 넘으면 하위 UI를 `widgets/{domain}/components/`로 내린다.

**근거**: Next.js 관례상 page는 라우팅 책임만 지는 게 자연스럽다. 클라이언트 훅 호출은 사실상 API 호출 로직이라 page에 두지 않는다.

**버린 대안**: `helpers.ts` 추출만으로 버티기(JSX·상태가 남음), 페이지 틀을 page에 남기기, `containers/` 하위 폴더(도메인당 페이지 수가 적어 진입점이 한 칸 숨음), `Screen`/`View`/`PageClient` 명칭(`View`는 "로직 없는 표현"으로 오해, `Screen`은 낯섦).

## 결정 2 — widgets를 유지하고 도메인 폴더로 구성한다 (로직 보유 허용)

`src/widgets/`는 백엔드 swagger 도메인 기준 kebab-case 폴더(`auth`, `home`, `payout-account`, `product-request`, `recommended-product`, `user`, `wish`)로 나눈다. `widgets/main`은 `home`으로 개명한다. widgets의 "로직 없음" 제약은 폐지하고 widget·Container는 상태·핸들러·훅을 가질 수 있다. 여러 도메인이 쓰는 로직 없는 순수 UI는 `src/components/`에 두고 `widgets/common`은 만들지 않는다. 의존 방향은 `app → widgets → hooks → apis → Backend`를 유지한다.

**근거**: 공유 컴포넌트가 많아 `_components/` co-location은 공유 범위가 넓어질수록 상위 세그먼트로 끌려 올라가 페이지 경로와 멀어진다. 도메인 폴더에 모으면 "도메인 컴포넌트는 `widgets/{domain}/`" 한 규칙으로 관리된다.

**버린 대안**: `_components/`에 co-location(공유 경로가 과도하게 올라감), 공유 시에만 `src/components/`로 승격(도메인 로직이 범용 경계를 무너뜨림), `widgets/common`(`utils → widgets` 의존 충돌, `components/`와 역할 중복).

## 결정 3 — MSW 핸들러를 도메인별로 분리한다

핸들러를 `src/apis/{domain}/{domain}Service.msw.ts`에 두고 `src/mocks/handlers.ts`는 각 배열을 합치는 aggregator로만 남긴다(MSW의 `setupServer`/`setupWorker`가 단일 배열을 요구하기 때문). 여러 도메인이 함께 쓰는 mock 데이터·헬퍼는 교차 import를 피하려 `src/mocks/`에 두고, e2e가 쓰는 상수(`EXISTING_USER_KAKAO_CODE` 등)는 해당 `.msw.ts`에서 export한다. `api-connect` 스킬의 mock 단계도 이 방식으로 고쳤다.

확장자는 `.msw.ts`다. 내용이 MSW 전용 핸들러 정의이고, 나중에 MSW를 교체해도 대상을 파일명으로 식별할 수 있기 때문이다.

**근거**: `apis/`·`hooks/`와 같은 도메인별 분리를 mock에도 적용하고, 서비스 파일 옆에 두어 API 수정 시 mock 누락을 줄인다.

**버린 대안**: `src/mocks/{domain}.ts`(변경 누락 위험), `src/apis/{domain}/mocks/`(폴더 깊이 증가), `.mock.ts`(데이터 목으로 오인).

## 결정 4 — providers 폴더를 없애고 lib로 통합한다

`QueryProvider.tsx`·`MswProvider.tsx`·`MswInit.tsx`를 `src/lib/`로 옮기고, `lib/`의 정의를 "앱 전역 설정값·인스턴스 + 이를 쓰는 `'use client'` wrapper/초기화 컴포넌트"로 넓힌다. 설정(`queryClient.ts`)과 JSX wrapper는 파일명으로 구분하고, `lib/`가 대략 8~10개를 넘으면 `lib/providers/`로 분리한다. `store`·`constants`·`mocks`·`types`는 경계 혼란 사례가 없어 현행 유지한다.

**근거**: `queryClient.ts` 1개 때문에 최상위 폴더를 따로 두는 건 과했다. `lib`라는 넓은 이름 아래 두면 `MswInit.tsx`의 역할 불일치도 해소된다.

**버린 대안**: 처음부터 `lib/providers/`(`lib/`가 5개 파일뿐), `lib`를 없애고 `providers`로 통합(비컴포넌트 전역 설정이 늘어날 수 있음), `lib`·`utils`·`providers` 전부 통합, `store`·`constants` 등까지 재검토(구체적 불편 사례 없음).

## 결정 5 — `helpers.ts`를 없애고 순수 함수는 `utils/{domain}/`에 둔다

페이지·widget 옆 `helpers.ts`는 만들지 않는다. 도메인 전용 순수 함수는 `src/utils/{domain}/`(kebab-case 폴더, camelCase 파일), 범용은 `src/utils/` 직속에 둔다. 테스트는 같은 폴더의 `__tests__/`에 둔다. 이미 `utils/`에 있는 `wishPromptStorage.ts` 같은 도메인 종속 파일도 도메인 폴더로 옮기고, [utils_storage_helper_exception.md](utils_storage_helper_exception.md)의 Storage 헬퍼 예외는 유지하되 "도메인 종속 파일은 `utils/`에 둘 수 없다"는 전제만 갱신한다.

**근거**: `apis/{domain}`·`types/{domain}`·`hooks/*/{domain}`과 같은 "도메인 폴더 + 직속(공통)" 규칙으로 맞춘다. 기존 "도메인 비종속" 정의는 현실과 어긋나 있었다.

**버린 대안**: `widgets/{domain}/helpers.ts` 유지(제거 목표와 어긋남), 컴포넌트 파일에 인라인(테스트하려면 export 필요), 커스텀 훅으로 흡수(상태 없는 함수까지 훅이 되고 단위 테스트가 어려움).

## 결정 6 — 도메인 폴더명은 모든 레이어에서 kebab-case로 통일한다

`apis/`·`hooks/`·`types/`의 `productRequest`·`recommendedProduct` 폴더를 `product-request`·`recommended-product`로 바꿔 `widgets/`·`utils/`와 맞춘다. 파일명은 camelCase 그대로이고 한 단어 도메인은 영향이 없다. `types/`의 "백엔드 리소스명을 따른다"는 규칙은 어휘에 대한 것이고 폴더 표기는 kebab-case로 변환한다.

**근거**: 디렉터리명은 kebab-case, 컴포넌트 파일만 PascalCase가 일반적이다. 대소문자를 구분하지 않는 Windows·macOS와 Linux CI 사이에서 camelCase 폴더는 이름 변경이 git에 안 잡히거나 CI에서만 경로 에러가 난다. Next.js 라우트 폴더도 kebab-case다.

**버린 대안**: camelCase로 통일(대소문자 문제가 남고 이미 kebab-case인 폴더까지 바꿔야 함).

## 미확정

- 도메인 간 widget import 허용 여부(`widgets/{a}` → `widgets/{b}`): 필요해지는 시점에 결정한다.
- `utils/` 기존 파일의 도메인 분류 목록: 구현 단계에서 파일별로 판단한다.

## 영향

- 점진 적용 순서: 컨벤션 문서(`code_style.md`, `api-connect` 스킬, `utils_storage_helper_exception.md`) 갱신 → `lib`+`providers` 통합 → mock 분리 → Container 패턴 + `utils/{domain}/` 분리(`payout-account` 파일럿 → `widgets/main`을 `home`으로 개명 → 나머지).
- `code_style.md`의 의존 방향, `app/`·`widgets/`·`utils/`·`lib/` 설명, 함수 길이 규칙(`helpers.ts` → `utils/{domain}/`)을 이 결정에 맞춰 고친다. `providers/` 항목은 삭제한다.
- CLAUDE.md의 자동 리뷰 게이트는 `src/widgets/`·`src/utils/`를 이미 포함해 변경이 필요 없다.
- 검증: 각 단계 후 `pnpm build` / `pnpm test` / `pnpm lint`. import 경로 누락은 TypeScript 컴파일 에러로 드러난다.

## 번복 이력

2026-11-10 최초 결정은 결정 1(Container를 라우트 세그먼트의 `_components/`에 co-location), 결정 2(`src/widgets/` 해체 후 사용 범위별로 `_components/` 또는 `src/components/`로 재배치)였다. 2026-11-11 구현 착수 전에 번복했다. 여러 페이지가 같이 쓰는 컴포넌트가 많아 `_components/` 규칙을 따르면 공유 범위만큼 상위 세그먼트로 올라가 페이지 경로와 멀어지고 같은 도메인 컴포넌트를 찾는 곳이 흩어졌기 때문이다. 대신 `helpers.ts` 제거와 순수 함수 위치(결정 5)를 새로 정했다.
