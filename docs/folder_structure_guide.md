# 폴더 구조 가이드 (`src/`)

> 이슈 #70 폴더 구조 리팩토링 결과를 팀원용으로 요약한 문서. 규칙의 원문은 [code_style.md](../.claude/rules/code_style.md), 결정 배경·버린 대안은 [decisions/folder_structure_refactoring.md](decisions/folder_structure_refactoring.md).

## 1. 한 줄 요약

**페이지(`app`)는 라우팅만, 화면 로직은 `widgets`의 Container가, 순수 계산은 `utils/{domain}/`이, 서버 통신은 `hooks → apis`가 맡는다.**

```
app  →  widgets  →  hooks  →  apis  →  Backend
(라우팅)  (화면·로직)  (TanStack Query)  (ky 호출)
```

화살표 방향으로만 import한다. 거꾸로(`apis → hooks`, `components → apis` 등)는 금지.

## 2. 폴더별 역할

| 폴더                        | 넣는 것                                                                                                                     | 넣지 않는 것                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `app/`                      | `page.tsx`(Container 한 줄 렌더), layout, route handler, metadata                                                           | UI·상태·핸들러·비즈니스 로직                 |
| `widgets/{domain}/`         | 해당 도메인 전용 컴포넌트, **`{PageName}Container.tsx`**. 상태·핸들러·훅 사용 가능                                          | ky 직접 호출 (반드시 `hooks`를 통함)         |
| `components/`               | 여러 도메인이 쓰는 **로직 없는 순수 UI** (Button, Dialog, ProductDetailView …)                                              | 도메인 로직, `apis` import                   |
| `hooks/queries/{domain}/`   | 조회 훅 (`useQuery`), 1 API = 1 파일                                                                                        | HTTP 직접 구현 (`apis` service만 참조)       |
| `hooks/mutations/{domain}/` | 변경 훅 (`useMutation`), 1 API = 1 파일                                                                                     | 〃                                           |
| `hooks/` 직속               | 서버와 무관한 React 훅 (`useClearableInput` 등)                                                                             | `widgets`·`components` import                |
| `apis/{domain}/`            | `{domain}Service.ts`(API 호출), `{domain}Service.msw.ts`(MSW mock). 최상위 `client.ts`(브라우저)·`server.ts`(서버 컴포넌트) | 화면·훅 import                               |
| `utils/{domain}/`           | 그 도메인에서만 쓰는 **순수 함수**와 테스트                                                                                 | React 상태·UI 로직                           |
| `utils/` 직속               | 어느 도메인에서도 쓰는 범용 순수 함수 (`cn`, `isValidUrl` …)                                                                | 도메인 종속 코드                             |
| `lib/`                      | 앱 전역 설정·인스턴스(`queryClient.ts`)와 Provider 컴포넌트(`QueryProvider.tsx`)                                            | 도메인 로직                                  |
| `constants/`                | 여러 파일이 재사용하는 상수 테이블                                                                                          | 한 곳에서만 쓰는 값                          |
| `types/{domain}/`           | 도메인 타입. 공통 타입은 `types/` 직속                                                                                      | —                                            |
| `mocks/`                    | MSW 핸들러 aggregator(`handlers.ts`), 도메인 간 공유 mock 데이터                                                            | 도메인별 핸들러 (→ `apis/{domain}/*.msw.ts`) |
| `store/`                    | Zustand 전역 상태                                                                                                           | —                                            |
| `stories/`                  | Storybook 파일(`*.stories.tsx`) 모음                                                                                        | 컴포넌트와 co-location                       |
| `styles/`·`assets/`         | 디자인 토큰, 폰트·아이콘·이미지                                                                                             | —                                            |

## 3. 페이지 하나가 만들어지는 방식

`wish/[wishId]` 페이지 예시.

| 단계          | 파일                                                    | 하는 일                                    |
| ------------- | ------------------------------------------------------- | ------------------------------------------ |
| ① 라우트      | `app/(afterLogin)/wish/[wishId]/page.tsx`               | `<WishDetailContainer />` **한 줄만** 렌더 |
| ② 화면        | `widgets/wish/WishDetailContainer.tsx` (`"use client"`) | 훅 호출, 상태·핸들러, 하위 컴포넌트 조합   |
| ③ 서버 데이터 | `hooks/queries/wish/useWishQuery.ts`                    | `wishService`를 감싼 `useQuery`            |
| ④ HTTP        | `apis/wish/wishService.ts`                              | ky 호출                                    |
| ⑤ 순수 계산   | `utils/wish/resolveWishStageTitle.ts`                   | 입력 → 출력만 있는 함수 (단위 테스트 용이) |
| ⑥ 공용 UI     | `components/ProductDetailView.tsx`                      | 여러 페이지가 같이 쓰는 로직 없는 화면     |

`page.tsx`에 **허용**되는 것: metadata, 서버 fetch, 인증, redirect, route params를 Container에 넘기기. 그 외 로직은 Container로.

## 4. 도메인 폴더 이름 (kebab-case)

백엔드 swagger 도메인 기준이며, **모든 레이어(`widgets`·`utils`·`apis`·`hooks`·`types`)에서 같은 kebab-case 이름**을 쓴다. 파일명은 camelCase 그대로(`productRequestService.ts`).

| 도메인    | 폴더 이름             | 쓰이는 레이어                      |
| --------- | --------------------- | ---------------------------------- |
| 인증      | `auth`                | widgets, utils, apis, hooks, types |
| 홈        | `home`                | widgets                            |
| 출금 계좌 | `payout-account`      | widgets, utils                     |
| 상품 요청 | `product-request`     | widgets, utils, apis, hooks, types |
| 추천 상품 | `recommended-product` | widgets, utils, apis, hooks, types |
| 위시      | `wish`                | widgets, utils, apis, hooks, types |
| 사용자    | `user`                | apis, hooks, types                 |

## 5. 네이밍·배치 규칙

| 대상            | 규칙                                                                                        | 예시                                                |
| --------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Container       | `{PageName}Container.tsx` — **페이지 이름** 기준, 페이지당 1개, 하위 컴포넌트엔 붙이지 않음 | `PayoutAccountContainer`, `WishDetailContainer`     |
| 도메인 폴더     | 모든 레이어에서 kebab-case                                                                  | `product-request`, `recommended-product`            |
| 컴포넌트 파일   | PascalCase                                                                                  | `WishCard.tsx`                                      |
| 그 외 파일·함수 | camelCase                                                                                   | `resolveWishStageTitle.ts`                          |
| API service     | `{domain}Service.ts`, mock은 `{domain}Service.msw.ts`                                       | `wishService.msw.ts`                                |
| Storage 헬퍼    | `{domain}Storage.ts` (순수 함수 아니어도 `utils/`에 허용)                                   | `utils/wish/wishPromptStorage.ts`                   |
| 테스트          | 대상과 같은 폴더의 `__tests__/`                                                             | `utils/wish/__tests__/`                             |
| 스켈레톤        | 대상 컴포넌트와 같은 폴더의 `skeleton/`                                                     | `components/skeleton/ProductDetailViewSkeleton.tsx` |
| `.md` 문서      | snake_case                                                                                  | `folder_structure_guide.md`                         |

**`helpers.ts`는 만들지 않는다.** 페이지·widget 옆에 두던 순수 함수는 `utils/{domain}/`으로 간다.

## 6. "이 코드 어디에 두지?" 판단표

| 질문                                         | 답                                           |
| -------------------------------------------- | -------------------------------------------- |
| 페이지 진입점이다                            | `app/.../page.tsx` → Container 렌더만        |
| 상태·이벤트 핸들러·훅이 있는 페이지 화면이다 | `widgets/{domain}/{PageName}Container.tsx`   |
| 한 도메인 안에서만 쓰는 UI다                 | `widgets/{domain}/`                          |
| 여러 도메인이 쓰는데 로직이 없는 UI다        | `components/`                                |
| 입력 → 출력만 있는 계산·변환·판정 함수다     | 한 도메인용 `utils/{domain}/`, 범용 `utils/` |
| sessionStorage/localStorage 읽기·쓰기다      | `utils/{domain}/{domain}Storage.ts`          |
| 서버 데이터를 가져오거나 바꾼다              | `hooks/queries                               | mutations/{domain}/`+`apis/{domain}/` |
| 서버와 무관한 React 훅이다                   | `hooks/` 직속                                |
| 앱 전체 설정·Provider다                      | `lib/`                                       |
| 로딩 shimmer다                               | 대상 컴포넌트 옆 `skeleton/`                 |

## 7. Container 배치 규칙 (A → C)

| 단계         | 조건                                    | 구조                                                               |
| ------------ | --------------------------------------- | ------------------------------------------------------------------ |
| **A (기본)** | 도메인 폴더 파일 ≤ 약 10개              | `widgets/{domain}/` 최상단에 Container와 하위 컴포넌트를 같이 둔다 |
| **C (전환)** | 약 10개 초과, Container를 찾기 어려워짐 | 하위 UI 컴포넌트를 `widgets/{domain}/components/`로 내린다         |

현재 전부 A 형태다. `containers/` 폴더나 `widgets/common`은 만들지 않는다.

## 8. 금지·주의

| 금지                                      | 이유·대안                                          |
| ----------------------------------------- | -------------------------------------------------- |
| `page.tsx`에 로직 작성                    | Container로 옮긴다                                 |
| `widgets/`·`components/`에서 ky 직접 호출 | `hooks → apis`를 통한다                            |
| `components/` → `apis` import             | 의존 방향 위반                                     |
| `hooks/` → `widgets`·`components` import  | 의존 방향 위반 (DOM은 ref·인자로 받는다)           |
| `widgets/common` 신설                     | 범용 UI는 `components/`, 범용 함수는 `utils/` 직속 |
| `helpers.ts` 신설                         | `utils/{domain}/`                                  |
| `utils/`에 React 상태·UI 로직             | Container나 훅으로                                 |

## 9. 미확정·미정리

- 도메인 간 widget import(`widgets/{a}` → `widgets/{b}`) 허용 여부는 정하지 않았다. 필요해지는 시점에 결정한다.
- `app/helpers.ts`, `app/api/_lib/helpers.ts`, `app/api/sentry/webhook/helpers.ts`는 route handler 쪽 파일이라 이번 리팩토링 범위에서 옮기지 않았다.
