# 펀딩 상세 첫 화면에 닫힌 시트 코드가 실려 있던 문제

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #278, 브랜치 `refactor/278-funding-detail-performance`, `src/widgets/funding/FundingDetailView.tsx`

## 문제 상황

펀딩 상세(`/funding/12`, MSW 빌드)의 Lighthouse 중앙값은 Performance 79, LCP 5,539ms였다. 첫 화면 JS는 518KB였고, 그중 쓰이지 않는 JS가 140KB로 잡혔다. LCP 구간에서는 요소를 그리기까지의 지연(Element render delay)이 1,210ms로 가장 컸다.

## 과정

1. LCP 요소는 상품 사진이 아니라 진행 카드의 상자 그래픽(`FundingProgressGraphic`, 인라인 SVG)이었다. 그래서 사진 우선순위 기법(`fetchPriority`)은 맞지 않는다.
2. 카드는 `/api/fundings/12/management` 응답 뒤에 그려진다. 따라서 LCP는 「JS 다운로드·실행 → 관리 상세 API → 렌더」 순서를 따른다.
3. `FundingDetailView.tsx`는 첫 화면에서 닫혀 있는 시트·플로우 12개를 정적으로 import하고 있었다. 보태기 금액, 편지, 비밀번호, 송금 안내, 롤링페이퍼, 감사 카드, 더보기, 입금 확인, 보탬 수정 등이다.
4. `/my/profile`에서는 시트만 빼서는 효과가 없었다(462 → 459KB, 다른 정적 import 경로가 남아 있었음). 그래서 적용 뒤 첫 화면 JS가 실제로 줄었는지 확인하기로 했다.

## 해결

- `FundingDetailView.tsx`: 닫힌 시트·플로우 12개를 `next/dynamic`(`ssr: false`)으로 바꿨다. `BotemPopupFriend`는 `import type`으로만 가져온다.
- 홈과 달리 「처음 열 때 마운트」는 하지 않았다. 시트는 지금처럼 항상 렌더되고, 코드는 첫 화면 JS와 분리돼 하이드레이션 뒤 따로 받는다.
- 단위 테스트에서 팝업·시트가 비동기로 나타나므로, `FundingDetailView.test.tsx`에서 해당 요소를 찾는 3줄을 `findByRole`로 바꿨다.

## 개선 결과

| 지표                       | 개선 전 | 개선 후 | 측정 도구               |
| -------------------------- | ------- | ------- | ----------------------- |
| Performance                | 79      | 80      | Lighthouse 13.6 (로컬)  |
| LCP                        | 5,539ms | 5,242ms | Lighthouse 13.6 (로컬)  |
| LCP Element render delay   | 1,210ms | 43ms    | `lcp-breakdown-insight` |
| Speed Index                | 3,115ms | 2,939ms | Lighthouse 13.6 (로컬)  |
| TBT                        | 90ms    | 76ms    | Lighthouse 13.6 (로컬)  |
| 첫 화면 JS 전송량          | 518KB   | 432KB   | Lighthouse 전송량       |
| 쓰이지 않는 JS (예상 절감) | 140KB   | 139KB   | `unused-javascript`     |

- 조건: `NEXT_PUBLIC_MSW_ENABLED=1 NEXT_PUBLIC_MSW_LIGHTHOUSE=1 pnpm build`, `pnpm start -p 3200`, `Cookie: isLoggedIn=true`, Lighthouse 모바일 기본 설정(CPU 4배 감속), 3회 중앙값. 개선 전 커밋은 `b5cf5f6`.
- 개선 전 1회차는 서버를 막 띄운 직후라 TBT가 3,862ms로 튀었다. 중앙값에서는 빠진다.
- 개선 후 3회 LCP는 5,200~5,294ms였다. 개선 전 2·3회차(5,537~5,539ms)와 겹치지 않는다.

## 남은 한계

- MSW 빌드 값이라 목 응답 지연과 목 청크 때문에 절대값은 운영보다 나쁘다. 전후 비교에만 쓴다. 운영 값은 **미측정**이다.
- 「쓰이지 않는 JS」는 139KB로 거의 그대로다. 남은 양은 react-dom 등 여러 페이지가 함께 쓰는 청크(`2bz3i4enfbfjr.js` 116KB 중 59KB 미사용)에 있다.
- LCP의 가장 큰 덩어리는 여전히 「JS 실행 → 관리 상세 API」 의존 관계다(Resource load delay 826ms). 요청 순서를 이어서 진단했지만 코드로 당길 곳이 없어 적용하지 않았다(아래 「요청 순서 진단」).
- 시트를 처음 열 때 코드가 아직 도착하지 않았으면 열림이 늦어질 수 있다. 느린 회선에서의 첫 열림 지연은 **미측정**이다.
- 실제로 끊긴 회선에서 재시도가 몇 번 만에 성공하는지는 **미측정**이다(아래 「코드 로딩 실패 처리」는 요청을 전부 끊은 경우만 확인했다).
- 펀딩 상세 E2E 스펙이 없어 E2E로는 확인하지 않았다. 관련 단위 테스트 99건으로 대신 확인했다.

## 요청 순서 진단 (적용 안 함)

이슈 #278 체크리스트의 「상세 조회 요청 워터폴 제거」를 이어서 진단했다. 코드로 줄일 몫이 작아 바꾸지 않았다.

- **새로고침(콜드 로드)**: `/management`와 `/users/me/profile`은 이미 동시에 나간다(측정 화면 기준 362ms 시작). 그 앞 약 285ms는 MSW 워커 시작 대기(`MswInit.tsx`)라 측정 빌드에만 있다. `/result`는 `/management` 뒤에 이어지지만 마감된 내 펀딩의 버튼 문구에만 쓰여 LCP와 무관하다. 동시에 보내면 마감 전 펀딩에서 409가 콘솔 에러로 잡힌다(home_no_funding_parallel_request와 같은 이유). 서버에서 미리 받는 방법은 `server_component_auth_scope` 결정 때문에 쓸 수 없다.
- **홈 카드 → 상세 이동**: 클릭 기준 시간을 쟀다. 클릭 뒤 상세 진행 카드(`aria-label="펀딩 달성률"`)가 나타나기까지 중앙값 599ms(596~607ms, 7회)였다. 클릭 9ms 뒤 RSC 요청, 64ms 뒤 `/fundings/15/management` 요청이 시작된다. 남은 약 540ms 중 500ms는 목 응답 지연(`delay(500)`)이다.
- 따라서 카드 클릭 때 `prefetchQuery`를 걸어도 당겨지는 몫은 최대 약 55ms(약 9%)다. 효과에 비해 홈 파일 변경 범위가 커서 적용하지 않았다.
- 더 당기려면 클릭 전에 요청해야 한다. `pointerdown`은 실기기의 누름 시간만큼만 이득이고, 보이는 카드를 미리 받으면 상세로 가지 않는 사용자도 카드마다 요청 1건을 더 보낸다. 둘 다 **미측정**이다.
- 측정 조건: MSW production 빌드(시트 지연 로딩 반영), Playwright Chromium `Pixel 7`, 지연 150ms·다운로드 1.6Mbps·CPU 4배 감속, 매회 새 브라우저, 홈 `networkidle` 뒤 3초 대기 후 첫 카드 버튼 클릭.

## 코드 로딩 실패 처리

지연 로딩으로 바꾸자 새 실패 경로가 생겼다. 시트 코드를 받지 못하면 그 시트가 렌더 중 에러를 던지고, 가장 가까운 에러 경계인 `app/error.tsx`가 화면 전체를 에러 화면으로 바꾼다. 시트는 닫혀 있어도 항상 렌더되므로 사용자가 시트를 열지 않아도 이렇게 된다. `next/dynamic`은 안에서 `React.lazy`를 모듈 단위로 한 번만 만들기 때문에, 한 번 실패하면 페이지를 새로 불러오기 전까지 다시 받지 않는다.

- `utils/retryImport.ts`: `dynamic(() => retryImport(() => import(...)))`처럼 넘기기 전에 감싸서, 1초 간격으로 2번 더 받아 본다. Turbopack 런타임은 청크를 1번 재시도한 뒤 실패를 지우므로 앱에서 다시 `import()`하면 실제로 다시 요청한다. `import()`는 `dynamic()` 호출 안에 리터럴 경로로 둬야 Next가 청크를 나눈다.
- 재시도까지 실패하면 `LazyLoadError`로 감싸 던진다. `components/LazyLoadBoundary.tsx`(`withLazyLoadBoundary`로 시트마다 감쌈)는 이 에러만 잡아 그 시트를 비우고 Sentry에 보고한다. 사용자가 그 시트를 열려고 하면 "화면을 불러오지 못했어요" 안내를 띄운다. 그 밖의 렌더 에러는 시트 코드의 버그이므로 다시 던져 원래 에러 화면으로 넘긴다. `next/dynamic`은 `lazy(() => loader().then(...))` 형태라 `LazyLoadError`를 감싸지 않고 그대로 전달한다.
- 송금 안내·비밀번호 시트는 `onClose`가 닫기가 아니라 "그만둘까요?" 확인창을 여는 `requestExit`다. 그대로 쓰면 실패 안내의 확인을 눌렀을 때 확인창이 겹쳐 뜬다. 그래서 실패 안내 전용 닫기(`onLoadErrorClose`)를 따로 받는다. 비밀번호 시트는 편지 시트로 돌아가고, 송금 안내 시트는 보태기 플로우를 바로 종료한다(`handleExitConfirm`).

확인 결과:

- MSW production 빌드 `/funding/16`에서 Playwright `context.route`로 시트 청크 요청을 모두 끊었다(`page.route`는 MSW 서비스 워커를 거친 요청을 가로채지 못한다). 시트 청크 12개에 요청 72번이 나가 재시도가 동작했다. 이때도 에러 화면(「잠시 문제가 생겼어요」)은 뜨지 않았고 진행 카드는 그대로 보였다. 더보기를 누르면 실패 안내가 뜨고 확인을 누르면 닫혔다.
- 고치기 전에 화면 전체가 에러 화면으로 바뀌던 동작은 직접 재현하지 않았다. 코드와 에러 경계 구조로 추론한 것이다.
- `LazyLoadError`만 잡도록 바꾼 것과 `onLoadErrorClose`는 위 브라우저 확인 뒤에 들어갔다. 단위 테스트(`LazyLoadBoundary.test.tsx`, `retryImport.test.ts`)로만 확인했다.
