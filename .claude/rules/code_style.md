---
description: 코드 스타일 규칙 (src 하위 TS/TSX 작성 시)
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# Code Style

## 타입 선언

- 객체 타입 선언 키워드는 `interface`가 아닌 `type`을 사용한다.
  - 예: `type Props = { ... }`
- 타입 이름은 역할을 명확히 알 수 있게 짓는다. `enum`은 사용하지 않는다.

## 네이밍

- **컴포넌트 파일·식별자**: PascalCase
  - 예: `LoginForm.tsx`, `SeedBlock.tsx`
- **그 외 식별자·일반 파일**: camelCase (API service는 `+Service`)
  - 예: `formatDate.ts`, `loginService.ts`, `useLoginMutation`
- **도메인 폴더**(`widgets`·`utils`·`apis`·`hooks/queries|mutations`·`types` 하위): kebab-case로 통일. 두 단어 이상이면 하이픈으로 잇는다
  - 예: `product-request`, `recommended-product`, `payout-account` (파일명은 위 규칙대로 `productRequestService.ts` 등 camelCase 유지)
  - 이유: 대소문자를 구분하지 않는 Windows·macOS와 Linux CI 사이의 경로 불일치를 피하고, Next.js 라우트 폴더(kebab-case)와 표기를 맞춘다
- **`.md` 파일명**: snake_case
  - 예: `design_token_sync_pipeline.md`, `feat-1-login-ui.md` (kebab-case는 작업 브랜치 식별자 등 외부 출처 그대로 유지)

## 주석

- 주석은 **한국어**로 작성.
- 기본은 주석 없음. WHY가 비자명할 때만 한 줄 — 숨은 제약, 미묘한 invariant, 특정 버그 워크어라운드.
- WHAT을 설명하는 주석 금지(잘 지은 식별자가 이미 설명).

## 함수 길이

- **40줄 초과** 시 분리 검토 (JSX 포함 시 60줄까지 허용).
- 분리 기준은 "한 함수 = 한 책임". 단순히 줄 수를 줄이려고 의미 없는 헬퍼를 만들지 말 것.
- 페이지·라우트 단위 컴포넌트는 본문이 길어지면 도메인 순수 함수를 `utils/{domain}/`으로 추출(`helpers.ts`는 만들지 않는다).

## 파일·폴더 구조

계층 분리와 의존성 방향은 (`app → widgets → hooks → apis → Backend`)이다.

- **`app/`**: Next.js App Router 기반 파일 라우팅. URL·route configuration만 관리, UI·비즈니스 로직 작성 금지. `page.tsx`는 라우팅 진입점이며 `widgets/{domain}/{PageName}Container`를 한 줄로 렌더한다(route params 전달 포함). metadata·서버 fetch·인증·redirect만 page에 허용
  - **`(afterLogin)` 하위에 최상위 라우트 폴더를 새로 추가할 때**(예: `app/(afterLogin)/{new}/`): `src/proxy.ts`의 `matcher`에 `/{new}/:path*`를 반드시 추가. 빠뜨리면 비로그인 사용자가 로그인 가드 없이 해당 페이지에 직접 접근 가능
- **`widgets/`**: 백엔드 swagger 도메인 기준 폴더(kebab-case, 예: `widgets/wish/`, `widgets/recommended-product/`)로 나눠 해당 도메인 전용 컴포넌트를 둔다. 상태·핸들러·훅을 가질 수 있다.
  - **Container 네이밍**: page.tsx가 렌더하는 최상위 컴포넌트는 `{PageName}Container.tsx`(`"use client"`, 페이지 이름 기준, 페이지당 하나, 하위 컴포넌트에는 붙이지 않음). 예: `widgets/wish/WishDetailContainer.tsx`
  - **배치(A→C 전환)**: 기본은 도메인 폴더 최상단에 하위 컴포넌트와 함께 둔다(A). 파일이 대략 10개를 넘어 Container를 찾기 어려워지면 하위 UI 컴포넌트를 `widgets/{domain}/components/`로 내린다(C)
  - **그 외**: 여러 도메인이 쓰는 로직 없는 순수 UI는 `components/`에 둔다(`widgets/common`은 만들지 않는다). HTTP 요청이 필요하면 반드시 `hooks`를 통한다. 근거는 [decisions/folder_structure_refactoring.md](../../docs/decisions/folder_structure_refactoring.md) 결정 2
- **`components/`**: 여러 페이지에서 재사용하는 공통 UI. 비즈니스 로직과 독립적으로 유지
  - **컴포넌트 분리**: 한 파일 안에 컴포넌트가 2개 이상이면 별도 파일로 분리
  - 원자 컴포넌트도 하위 폴더 없이 `src/components/` 바로 아래 둔다 (예: `src/components/Button.tsx`)
  - 예외: 텍스트·모션 등 애니메이션 효과 컴포넌트(React Bits 계열)는 `src/components/effects/`에 모은다 (예: `src/components/effects/FoldText.tsx`)
- **스켈레톤 위치**: 로딩 스켈레톤은 대상 컴포넌트가 있는 폴더의 `skeleton/`에 둔다 (예: `widgets/recommended-product/skeleton/RecommendedWishListSkeleton.tsx`, `components/skeleton/ProductDetailViewSkeleton.tsx`). 테스트는 `skeleton/__tests__/`. 공용 `ShimmerBar`는 `components/skeleton/`
- **`hooks/queries/`** (조회, `useQuery`) / **`hooks/mutations/`** (변경, `useMutation`): HTTP 요청 구현을 직접 작성하지 않고 반드시 `apis` service를 통한다
- **`hooks/` 직속**: 서버와 무관한 React 훅(pan/zoom, 포커스 트랩 등). 지금은 도메인색 여부와 무관하게 전부 여기 평면 배치. `widgets`·`components` import 금지(DOM은 ref·인자로 받는다).- **`apis/`**: 서버와의 HTTP 통신. 최상위에 `client.ts`(브라우저용)·`server.ts`(서버 컴포넌트용) ky 클라이언트 인스턴스를 두고, 그 아래 도메인별 폴더에 해당 도메인에서 쓰는 API 호출 service 파일을 배치한다. 신규 작성 전 기존 파일 확인
  - 예: `src/apis/client.ts`, `src/apis/server.ts`, `src/apis/auth/authService.ts`, `src/apis/product-request/productRequestService.ts` (도메인 폴더는 kebab-case, 파일명은 camelCase)
- **`utils/`**: 도메인 폴더(`utils/{domain}/`, kebab-case) + 직속(범용 순수 함수). 특정 도메인에서만 쓰는 순수 함수는 도메인 폴더에, 어느 도메인에서도 쓰는 함수는 `utils/` 직속에 둔다. 테스트는 같은 폴더 `__tests__/`. React 상태·UI 로직 포함 금지. 예외: `{domain}Storage.ts` 네이밍의 sessionStorage/localStorage 읽기·쓰기 헬퍼는 순수 함수가 아니어도 허용(해당 도메인 폴더에 둔다) — 근거는 [decisions/utils_storage_helper_exception.md](../../docs/decisions/utils_storage_helper_exception.md)
- **`lib/`**: 특정 도메인에 속하지 않는 앱 전역 설정값·인스턴스와, 이를 사용하는 `'use client'` wrapper/초기화 컴포넌트(Provider 등). 설정은 camelCase, 컴포넌트는 PascalCase 파일명으로 구분하고, Provider는 root layout(`app/layout.tsx`)에서 import해 조립한다. 파일이 많아져(대략 8~10개 초과) 구분이 어려워지면 컴포넌트를 `lib/providers/`로 분리한다. 예: `src/lib/queryClient.ts`, `src/lib/QueryProvider.tsx`
- **`constants/`**: 여러 파일에서 재사용하는 상수 값 테이블(색상 매핑, 카테고리 목록 등). 새로 작성하기 전 기존 파일에 이미 있는지 먼저 확인한다
- **`stories/`**: Storybook 문서화 파일(`*.stories.tsx`). 대상 컴포넌트와 co-location하지 않고 `src/stories/` 바로 아래 모은다 (예: `src/stories/Button.stories.tsx`)
- **타입 관리**: 도메인 타입은 `src/types/{domain}/`에서 도메인별로 관리한다. 여러 도메인에서 공통으로 사용하는 타입은 `src/types/` 바로 아래에 정의한다. 컴포넌트·hooks·api 등 개별 파일 내부에서만 사용하는 타입은 해당 파일에 직접 정의할 수 있다. API 요청/응답을 그대로 표현하는 타입은 프론트 도메인명이 아니라 백엔드 리소스명을 따른다(`src/types/{백엔드 리소스}/`, 폴더명은 kebab-case로 표기)

의존성 금지: `apis → widgets/components/hooks`, `hooks → widgets/components`, `components → apis`, `components`·`widgets`에서 ky 직접 호출, `utils`에 React 기반 UI 로직.

## TanStack Query

- `queryFn`/`mutationFn`은 `apis` service 함수를 직접 참조한다 (예: `mutationFn: authService.postLogin`). 훅 내부에서 ky를 직접 호출하지 않는다.
- 훅은 API(엔드포인트) 단위로 1파일 1훅. `src/hooks/queries/{도메인}/use{Name}.ts`, `src/hooks/mutations/{도메인}/use{Name}.ts`에 위치한다.
- `QueryClient`는 `src/lib/queryClient.ts`에서 생성한다. 전역 에러 처리는 `QueryCache`/`MutationCache`의 `onError`에서 처리하고, 화면별 예외가 필요하면 `meta: { skipGlobalError: true }` + 훅 자체 `onError`로 우회한다.
- **버튼 클릭으로 요청(mutation)을 보낼 때는 `useRef` 동기 잠금을 건다.** `isPending`/`disabled`만으로는 렌더 반영 전 연타와 성공 직후 화면 이동 전 재클릭을 못 막는다. 핸들러에서 `if (lockRef.current) return; lockRef.current = true;`로 잠그고 `mutate(body, { onError: () => (lockRef.current = false) })`로 실패 때만 푼다(성공하면 이동·언마운트까지 유지). `isPending`은 버튼 로딩 표시용으로만 쓴다. 예: `widgets/recommended-product/RecommendedProductDetailContainer.tsx`. 근거는 [learnings/mutation_button_double_submit.md](../../docs/learnings/mutation_button_double_submit.md). 공통화 검토는 [todos/double_click_prevention.md](../../docs/todos/double_click_prevention.md)

## 컴포넌트 재사용

- 동일한 디자인이 필요하면 새 컴포넌트를 복사해 만들지 말 것
- 기존 컴포넌트에 props(onClick / variant / className 등)를 추가해 재사용할 수 있는지 먼저 검토한다
- props 개수 자체를 분리 기준으로 삼지 않는다. 컴포넌트의 책임이 불명확해지거나 서로 다른 역할이 섞이는 경우 별도 컴포넌트 분리를 검토한다
- 공유 Button, Badge 등 원자 컴포넌트는 `src/components/`에 위치
- 상수 재사용: 새 상수 작성 전 `src/constants/` 기존 파일 확인

## 이미지

- 정적 이미지 파일(`.png`, `.jpg` 등)을 렌더링할 때는 `<img>`가 아니라 `next/image`의 `<Image>`를 쓴다.
  - 이유: `import logo from "@/assets/.../x.png"`로 정적 import하면 Next 환경(Storybook의 `@storybook/nextjs-vite` 포함)에서 문자열이 아니라 `{ src, width, height }` 객체를 반환한다. `<img src={logo}>`처럼 그대로 넣으면 `src`가 `[object Object]`가 되어 이미지가 깨진다. `<Image src={logo}>`는 이 객체 형태를 그대로 받아 처리하도록 설계돼 있어 문제가 없다.

## XSS 방지 (사용자 입력)

- React의 `{value}` 렌더링은 자동 이스케이프되므로 입력값을 그대로 렌더한다. 입력 시점에 문자열을 살균·치환하지 않는다(`&`·`<` 변형과 이중 인코딩 발생).
- `dangerouslySetInnerHTML`·`innerHTML`은 쓰지 않는다. HTML 렌더링이 꼭 필요하면 DOMPurify(3.4.13 이상)로 살균한 값만 넣고 사전에 사용자와 상의한다.
- 사용자가 입력했거나 서버에서 받은 URL을 `href`·`src`·`window.open`·`router.push`에 넣을 때는 `utils/isValidUrl`(http/https만 허용)로 먼저 검증한다. `javascript:`·`data:` 스킴은 HTML 살균 라이브러리로 막을 수 없다.
- 새 입력 컴포넌트를 만들 때 위 항목을 점검한다.

## 일반

- 들여쓰기·세미콜론·따옴표는 ESLint / Prettier 설정을 따른다 (수동 결정 금지).
- 사용하지 않는 import / 변수는 본인 변경이 만든 것만 제거. 인접 dead code는 손대지 말 것.
