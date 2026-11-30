# 랜딩 중앙 애니메이션을 CSS 애니메이션으로 전환

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #257, 브랜치 `refactor/257-onboarding-performance`, `src/components/effects/hero-motion/`, `src/hooks/usePrefersReducedMotion.ts`

## 문제 상황

랜딩(`/`)의 TBT가 약 350ms였다. 중앙 애니메이션을 지연 로딩해도 첫 접속 때 framer-motion(약 48KB)을 내려받아 초기화했다.

## 과정

- 애니메이션을 같은 크기의 빈 영역으로 바꾼 빌드를 먼저 재서 얻을 수 있는 최대치를 확인했다(Performance 0.75 → 0.86, TBT 351 → 85ms, 7회 중앙값). 랜딩에서 framer-motion은 이 애니메이션 때문에만 내려받았다.
- Lottie: 재생 라이브러리(`lottie-web` 경량판 약 46KB, SVG판 약 63KB, gzip)가 필요해 전송량이 줄지 않아 제외했다.
- 움직임은 75개 요소의 이동·회전·크기·투명도뿐이라 CSS 애니메이션으로 옮길 수 있었다.

## 해결

- 브라우저에서 기존 데이터(`heroMotionData.ts`, 수정 없음)를 `@keyframes` 문자열로 바꿔 `<style>`로 넣는다(`heroMotionTrack.ts`의 `toCss`, `heroMotionCss.ts`). 생성 파일을 커밋하지 않고, 지연 로딩(`ssr: false`)은 유지해 첫 화면의 HTML·CSS는 늘지 않는다.
- 구간별 이징은 keyframe의 `animation-timing-function`으로 옮겼다.
- 가로·세로 이동은 타이밍이 달라 요소를 하나 더 두고, 가로·세로 크기는 타이밍이 같아 `scale` 하나로 합쳤다.
- `rotate-*` 유틸(개별 속성)은 `scale`보다 바깥에 적용돼 눌림 방향이 달라진다. 크기가 변하는 기울어진 요소는 `transform: rotate()`로 기울였다.
- framer의 `useReducedMotion`은 `usePrefersReducedMotion`으로 대체했다.

## 개선 결과

| 지표 (7회 중앙값, 범위) | 개선 전            | 개선 후            | 측정 도구     |
| ----------------------- | ------------------ | ------------------ | ------------- |
| Performance             | 0.75 (0.72~0.76)   | 0.85 (0.84~0.86)   | Lighthouse 12 |
| TBT                     | 358ms (344~444)    | 140ms (121~146)    | Lighthouse 12 |
| LCP                     | 4389ms (4363~4570) | 3912ms (3908~4060) | Lighthouse 12 |
| FCP                     | 1809ms (1808~1820) | 1809ms (1808~1823) | Lighthouse 12 |
| JS 전송량               | 311KB              | 264KB              | Lighthouse 12 |
| JS 실행 시간            | 731ms              | 349ms              | Lighthouse 12 |

측정 조건: 별도 git worktree에서 변경 전(`7f18058`)과 후를 각각 `pnpm build`하고, 빌드를 따로 복사해 `next start`(전 3000, 후 3001 포트)로 띄운 뒤 Lighthouse 모바일 기본값으로 번갈아 7회씩 쟀다. 전후 모두 `local('Pretendard …')` 항목을 지워 미설치 기기를 재현했다.

재생 중 비용(Chromium, CPU 4배 감속, 로드 2초 뒤 6.8초 동안 메인 스레드 작업 시간, 5회 중앙값)은 10ms → 78ms로 늘었다(전체 시간의 약 0.1% → 1.1%). framer-motion 14는 이동·회전·투명도를 이미 브라우저 기본 애니메이션으로 재생하고 있어, 이번 개선은 내려받기와 시작 비용에서 나왔다.

화면 비교(Chromium, 390px, 15개 시점, 요소 136개): 불투명도 차이 0, 위치 차이는 빠르게 움직이는 요소 1개의 1.83px를 빼면 1px 이하, 다른 픽셀은 최대 0.11%였다. 모션 감소 설정에서는 픽셀까지 같았다.

## 남은 한계

- 목표 0.9에는 LCP가 남는다.
- 개별 속성(`translate`·`rotate`·`scale`)은 iOS 14.4 이하 Safari에서 지원되지 않는다. Safari·iOS 실기기는 `미측정`.
- 같은 컴포넌트를 쓰는 선물 인증·상품 요청 완료 화면은 직접 확인하지 않았다.
