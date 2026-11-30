# 홈 첫 카드 사진(LCP)이 늦게 그려지던 문제

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 브랜치 `refactor/255-home-performance`, `src/widgets/home/HomeFundingTab.tsx`, `src/widgets/home/HomeContainer.tsx`, `src/widgets/home/FundingCard.tsx`, `src/hooks/useImagesReady.ts`

## 문제 상황

CI Lighthouse(MSW 빌드, 실행 #46401414670)에서 `/home`의 Performance가 52였다. FCP는 0.9s로 빨랐지만, LCP가 6.7s, TBT가 1,100ms였다. 헤더는 금방 보이는데 첫 펀딩 카드 사진이 한참 뒤에 그려졌다.

## 과정

1. LCP 요소는 첫 펀딩 카드의 사진(카드 뒤에 깔린 흐린 글로우 이미지, 카드 사진과 같은 URL)이었다. LCP 구간을 나누면 사진 요청이 시작되기까지의 지연이 1.7s로 가장 컸다.
2. 사진 URL은 JS가 실행된 뒤 `/api/home/fundings` 응답이 와야 알 수 있다. 그래서 「JS 다운로드·실행 → 홈 API → 사진 요청」이 차례로 이어진다.
3. Lighthouse가 두 가지를 지적했다. 사진이 `loading=lazy`(next/image 기본값)였고, `fetchpriority=high`가 없었다.
4. 같은 세션에 넣은 「사진을 받은 뒤 스켈레톤 해제」가 참여자 프로필 사진과 옆 카드 사진까지 기다리고 있었다. 이 때문에 사진을 다 받은 뒤 그리기까지 최대 1,382ms가 더 걸린 측정이 있었다.
5. 리포트상 홈 첫 화면에서 쓰지 않는 JS가 184KB였다. 첫 화면에서 닫혀 있는 시트·다이얼로그 5개가 초기 번들에 들어 있었다.
6. 버린 대안: 서버에서 홈 데이터를 미리 받아 사진 URL을 HTML에 넣는 방법. 토큰이 브라우저 메모리에만 있고, 서버 컴포넌트에서 인증된 요청을 하지 않기로 결정해 두어([server_component_auth_scope.md](../decisions/server_component_auth_scope.md)) 이번 범위에서 뺐다.

## 해결

**1단계: LCP 사진 우선순위**

- `FundingCard.tsx`: `highPriorityImage`를 받으면 카드 사진과 글로우 이미지에 `loading="eager"`와 `fetchPriority="high"`를 붙인다. Next 16에서 `priority`가 deprecated라 이 두 옵션을 썼다.
- `FundingCardCarousel.tsx`: 처음 보이는 카드(`index === 0`)에만 `highPriorityImage`를 넘긴다.
- `useImagesReady.ts`: 미리 받는 `new Image()`에 `fetchPriority = "high"`를 준다. DOM에 붙지 않은 Image는 낮은 우선순위로 받기 때문이다.
- `HomeFundingTab.tsx`: 스켈레톤이 기다리는 사진을 첫 카드(또는 첫 추천 위시)의 상품 사진 1장으로 줄였다.

**2단계: 닫혀 있는 시트·다이얼로그 지연 로딩**

- `next/dynamic`(`ssr: false`)으로 초기 번들에서 뺐다.
  - `HomeContainer.tsx`: `FundingOpenSheet`, `HomeMyMenuSheet`
  - `HomeFundingTab.tsx`: `DepositConfirmSheet`, `SurpriseSendNowDialog`, `GiftPurchaseCheckDialog`
- 큰 두 시트는 처음 열 때까지 마운트하지 않는다. 한 번 열면 닫힘 애니메이션을 위해 계속 둔다.
  - `FundingOpenSheet`: 열림 상태가 처음 켜질 때 마운트
  - `DepositConfirmSheet`: 카드를 눌러 `sheetFundingId`가 정해질 때 마운트
- `HomeMyMenuSheet`는 마운트 시점에 URL을 보고 새로 연 것인지 새로고침으로 복원된 것인지 판단한다. 늦게 마운트하면 등장 애니메이션 판단이 틀어져서, 지연 로딩만 했다.

## 개선 결과

| 지표 | 개선 전 | 1단계 후 | 2단계 후 | 측정 도구 |
| ---- | ------- | -------- | -------- | --------- |
| Performance | 75 | 75 | 76 | Lighthouse 13.6 |
| LCP | 7,300ms (7,073~7,382) | 7,228ms (7,080~7,235) | **6,632ms** (6,631~7,822) | 〃 |
| 사진 다운로드 뒤 그리기까지 | 49 / 383 / 1,382ms | 38~49ms | 36~53ms | 〃 (LCP breakdown) |
| 첫 화면 JS 전송량 | 687KB | 687KB | **592KB** | 〃 (network-requests) |
| 쓰지 않는 JS | 184KB | 184KB | 162KB | 〃 (unused-javascript) |
| `loading=lazy` 미사용 / `fetchpriority` 지정 | 미충족 / 미충족 | 충족 / 충족 | 충족 / 충족 | 〃 (lcp-discovery) |
| TBT | 93ms | 106ms | 84ms | 〃 |
| FCP | 904ms | 905ms | 906ms | 〃 |

누적으로 LCP가 668ms(약 9%) 줄었고 첫 화면 JS가 95KB(14%) 줄었다. 1단계만으로는 LCP가 측정 오차 수준이었다. 사진 요청 전 단계(JS 실행 → API 응답)가 그대로였기 때문이다. LCP를 줄인 건 2단계다.

측정 조건

- `ee87600`에 홈 스켈레톤과 사진 대기(사진 전부 대기)를 넣은 작업 트리를 「개선 전」으로 잡았다. 같은 작업 트리에 단계별로 해결을 더해 쟀다.
- MSW를 켠 production 빌드(`NEXT_PUBLIC_MSW_ENABLED=1`, `NEXT_PUBLIC_MSW_LIGHTHOUSE=1`)를 썼다. `lighthouserc.mock.json`과 같은 `Cookie: isLoggedIn=true` 헤더로 `/home`을 단계마다 3회 재고 중앙값을 냈다(괄호는 범위).
- Lighthouse 기본 모바일 시뮬레이션: RTT 150ms, 1.6Mbps, CPU 4배 감속.
- 로컬 macOS에서 쟀다. CPU가 CI보다 빨라 TBT가 CI(1,100ms)보다 크게 낮게 나온다. CI 환경에서의 TBT 변화는 **미측정**이다. PR의 Lighthouse 워크플로 결과로 확인한다.
- MSW 빌드는 목 응답의 일부러 넣은 지연(홈 펀딩 0.8s)과 MSW 라이브러리 청크가 들어 있어 절대값이 실제 서비스보다 나쁘다. 결정 기록([lighthouse_msw_production_build.md](../decisions/lighthouse_msw_production_build.md))대로 같은 조건의 전후 비교에만 쓴다. 실제 서비스 수치는 **미측정**이다.
- 2단계 3회차는 FCP가 함께 튄 측정(1,225ms)이라 LCP 7,822ms는 중앙값에 반영되지 않았다.
- 기능 확인: 홈 E2E 11건 통과(펀딩 열기, 입금 확인 시트, 서프라이즈 지금 보내기, 구매 확인, 위시 추가). 내 메뉴 시트는 화면 캡처로 확인했다.

## 남은 한계

- LCP의 가장 큰 덩어리는 여전히 「JS 실행 → 홈 API → 사진 요청」 의존 관계다. 다음 후보는 가장 무거운 청크(CI에서 실행 1.45s)다. 크기로 대조하면 react-dom과 Sentry가 함께 묶인 청크로 보이지만, 해시가 달라 확정은 아니다. 번들 분석으로 Sentry 비중을 확인한 뒤 경량화를 검토한다.
- 지연 로딩한 시트는 처음 열 때 코드를 받는 만큼 열림이 늦어질 수 있다. 느린 회선에서의 첫 열림 지연은 **미측정**이다.
- 사진 대기 최대 3초 동안은 스켈레톤이 유지된다. 사진 서버가 느린 경우의 체감은 **미측정**이다.
