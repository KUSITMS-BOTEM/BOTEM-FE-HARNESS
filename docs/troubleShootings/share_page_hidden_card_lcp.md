# 공유 페이지의 펀딩 카드가 JS 실행 뒤에야 보이던 문제

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #277, 브랜치 `refactor/277-share-page-performance`, `src/widgets/funding/FundingProgressCard.tsx`, `src/widgets/funding/FundingProgressGraphic.tsx`, `src/widgets/funding/FundingDetailView.tsx`, `src/widgets/funding/ProductInfo.tsx`

## 문제 상황

`/share/{shareKey}`는 카카오톡 링크로 들어온 비로그인 방문자가 처음 보는 화면이다. 서버가 펀딩 데이터를 받아 HTML을 그리는데도, 핵심인 진행률 카드(달성률·상품)는 JS가 실행될 때까지 스켈레톤이었다. 개선 전 `simulate` LCP는 4.25s, `devtools` LCP는 5.20s였다.

## 과정

1. **LCP 구간.** `simulate`의 LCP 요소는 카드의 장식 그래픽(`mask-image`를 쓴 div)이었고, 대부분이 그리기 지연이었다.
2. **카드가 늦는 원인.** 카드는 부모 폭을 JS로 재서 `scale`을 정하고, 재기 전에는 `display:none`이었다. 320px 고정 폭이 좁은 화면에서 넘치는 것을 막으려던 처리다.
3. **상품 사진.** 48px 썸네일에 720px PNG 원본(383,583B)을 받고 있었다. 사진 요청만 차단해 재보니 LCP는 그대로였다(4.25 → 4.25s).
4. **카드만 먼저 보여주면 나빠졌다.** 소스를 고치지 않고 서버 HTML의 `display:none`만 바꿔 쟀더니 `simulate` LCP가 5.88s가 됐다. 카드가 일찍 보이면서 큰 상품 사진이 `High` 우선순위로 JS와 겹쳐 받아졌다. 사진까지 차단하면 4.24s였다. 그래서 사진 최적화를 먼저 적용했다.
5. **LCP가 여전히 JS 뒤에 기록됐다.** Playwright(`PerformanceObserver`)로 보니 카드를 먼저 보여줘도 "40%" 문구는 일찍 그려지지만, 마지막 LCP 항목은 장식 그래픽이고 JS 실행 뒤에 기록됐다. 마스크 SVG를 CSS에 data URI로 넣어도 같았고, JS를 막으면 그 항목이 아예 생기지 않았다. 애니메이션이 시작돼 다시 칠해질 때 기록되는 것으로 보인다(관찰에서 추론).
6. **닫힌 시트.** 첫 화면에서 닫혀 있는 시트들이 초기 번들에 실려 있었다. `next analyze` 모듈 그래프로 12개를 모두 빼면 약 87.5KB로 추정했다.

**버린 대안**

- 인라인 스크립트로 첫 그리기 전에 배율 계산: 정확하지만 `dangerouslySetInnerHTML`이 필요하다.
- CSS `tan(atan2())`로 길이를 나눠 배율 계산: 브라우저마다 계산이 달라 이미 쓰지 않기로 한 방식이다.
- `mask-image`를 인라인(data URI)으로: LCP 기록 시점이 바뀌지 않았다.
- 송금 안내·비밀번호 시트 지연 로딩: 코드를 받지 못하면 작성한 편지나 접수한 보탬의 계좌 안내를 잃을 수 있어 초기 번들에 남겼다.

## 해결

아래 순서로 하나씩 적용하고 매번 다시 쟀다.

1. **상품 사진**: `WishCard`의 최적화 판단을 `src/hooks/useOptimizedImage.ts`로 옮겨, 진행률 카드의 `ProductInfo`에서도 쓴다(`optimizeImage`). 이미지로 저장하는 카드(`FundingBragCard`)는 원본 그대로다.
2. **카드 SSR 표시**: 실측 전에는 컨테이너 쿼리로 부모 폭 구간별 `--card-scale`을 정해 그린다. 마운트 뒤에는 기존처럼 실측값을 쓴다.
3. **시트 지연 로딩**: 시트 10개를 `next/dynamic`(`ssr: false`)으로 빼고 `src/components/MountOnOpen.tsx`로 처음 열 때 마운트한다.
4. **장식 그래픽**: `mask-image` + `public/funding-progress-card/wave-mask.svg`를 같은 모양의 `clip-path: path()`로 바꿨다. SVG의 회전 변환은 좌표에 계산해 넣었다.

## 개선 결과

3회 중앙값. 측정 도구는 Lighthouse 13.6.0 모바일이다.

| 지표 (`simulate`) | 개선 전 | 1. 사진 | 2. 카드 SSR | 3. 시트 | 4. 그래픽 (최종) |
| ----------------- | ------- | ------- | ----------- | ------- | ---------------- |
| Performance       | 86      | 86      | 86          | 89      | **100**          |
| LCP               | 4.25s   | 4.24s   | 4.16s       | 3.72s   | **0.62s**        |
| FCP               | 0.62s   | 0.62s   | 0.62s       | 0.62s   | 0.62s            |
| Speed Index       | 1.31s   | 1.24s   | 1.45s       | 1.39s   | 1.48s            |
| TBT               | 0ms     | 0ms     | 0ms         | 0ms     | 0ms              |

| 지표 (`devtools`) | 개선 전 | 1. 사진 | 2. 카드 SSR | 3. 시트 | 4. 그래픽 (최종) |
| ----------------- | ------- | ------- | ----------- | ------- | ---------------- |
| Performance       | 76      | 77      | 79          | 81      | **94**           |
| LCP               | 5.20s   | 5.15s   | 4.90s       | 4.40s   | **2.42s**        |
| FCP               | 1.90s   | 1.90s   | 2.47s       | 2.47s   | 2.42s            |
| Speed Index       | 4.68s   | 4.64s   | 2.78s       | 2.77s   | **2.70s**        |
| TBT               | 0ms     | 0ms     | 0ms         | 0ms     | 0ms              |

| 전송량 (Lighthouse network-requests) | 개선 전 | 개선 후 |
| ------------------------------------ | ------- | ------- |
| 전체                                 | 868KB   | 427KB   |
| 첫 화면 JS                           | 428KB   | 360KB   |
| 이미지                               | 376KB   | 2KB     |

접근성 94, 권장사항 100, SEO 100은 전후가 같다. CLS는 전후 모두 0.001 미만이다.

Playwright(지연 150ms, 1.6Mbps, CPU 4배)에서 "40%"가 그려진 시각은 3.48s(개선 전, 1회) → 1.01~1.03s(개선 후, 3회)였다.

### 측정 조건

- 개선 전은 커밋 `b5cf5f6`(변경 없음). 같은 작업 트리에 단계별로 해결을 더해 쟀다
- 로컬 Windows. MSW를 끈 production 빌드, 비로그인, 생일 펀딩 1건
- 상세 API는 로컬 대역 서버(지연 50ms, `NEXT_PUBLIC_API_BASE_URL`로 연결). 상품 사진은 실제 S3 원본
- MSW 빌드는 `MswProvider`가 앱 전체를 `ssr: false`로 감싸 서버 렌더 HTML이 비므로 이 화면의 첫 방문을 재현하지 못한다
- `devtools` 측정은 HTML만 다시 압축해 넘기는 로컬 통과 프록시를 거쳤다(전후 동일)
- Sentry DSN은 비워 측정 트래픽이 수집되지 않게 했다

### 따로 확인한 것

- 폭 320·360·375·390·393·412·430·440·800px에서 JS 실행 전후의 카드 폭이 같고 가로 스크롤이 없다
- 그래픽 교체 전후의 JS 없는 390px 화면은 1,316,640px 중 1,240px(0.09%)만 채널 값이 8 넘게 달랐다(최대 50). WebKit 캡처에서도 같은 모양으로 그려졌다
- 단위 테스트 3,314건(그래픽 교체 전), 진행률 카드 관련 45건(교체 후), E2E 15건(Chromium, MSW 개발 서버) 통과

### 미측정

- 배포 환경(Vercel 변환·CDN), 실기기(iOS Safari, 카카오톡 인앱 브라우저)
- 지연 로딩한 시트의 느린 회선 첫 열림 시간. Network 스로틀을 걸고 버튼 클릭부터 시트 표시까지 재면 된다
- 로그인 회원·서프라이즈 펀딩 화면의 전후

## 남은 한계

- `devtools`의 FCP는 카드를 서버 HTML에서 보여준 뒤 1.90 → 2.47s로 늦어졌다(최종 2.42s). `simulate` FCP는 그대로이고 Speed Index는 줄었다. 원인은 확인하지 않았다(카드의 blur·blend를 첫 그리기에 함께 칠하는 비용으로 추정)
- `simulate`의 LCP 0.62s는 LCP가 서버 HTML의 문구가 되면서 JS가 계산에서 빠진 값이다. 체감 지표로는 `devtools`의 2.42s와 함께 본다
- 지연 로딩한 시트는 처음 열 때 코드를 받는다. 네트워크가 끊겼거나 새 배포로 청크가 사라지면 오류 화면이 뜰 수 있다(재현하지 않음)
- 상품 사진 최적화는 Vercel Hobby 변환 한도를 함께 쓴다. 실패하면 원본을 다시 받는다([product_image_optimization.md](../decisions/product_image_optimization.md))
- 쓰지 않는 JS(약 115KB)는 줄지 않았다. react-dom·Sentry 청크가 가장 크며 팀 합의가 필요하다
- JS 없이 보이는 구간의 배율은 흔한 휴대폰 폭에서만 정확하다. 그 사이 폭은 마운트 때 몇 % 커진다
