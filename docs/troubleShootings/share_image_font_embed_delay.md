# 보탬 완료 화면의 공유 이미지 생성 대기 단축

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #287, 브랜치 `refactor/287-complete-page-performance`, `src/utils/getUsedFontCSS.ts`, `src/utils/saveNodeAsImage.ts`

## 문제 상황

비회원이 메시지를 보태고 완료 화면에서 "공유하기"를 바로 누르면, 제한된 네트워크(지연 150ms·1.6Mbps·CPU 4배)에서 공유창이 열리기까지 약 10초를 기다렸다. 그사이 사용자 활성화가 만료돼 `navigator.share`를 부르는 시점의 `userActivation.isActive`가 `false`였다. 실제 브라우저라면 공유창이 막히고 PNG 다운로드로 넘어가는 조건이다.

## 과정

- `html-to-image@1.11.13`은 `fontEmbedCSS`를 주지 않으면 카드에 쓰인 글꼴 패밀리의 `@font-face`를 `unicode-range`·굵기 구분 없이 모두 받는다. `cacheBust: true`는 글꼴 주소에도 시각을 붙여 브라우저 캐시를 못 쓴다. "공유하기"를 누르기까지 글꼴 16개 1,655KB를 다시 받았다.
- 검토했다가 버린 방법
  - `cacheBust`만 끄기: 아직 안 받은 글꼴 조각은 여전히 받고, 상품 사진은 캐시 없이 받아야 해 유지한다.
  - `html-to-image`의 `getFontEmbedCSS`: 선택 기준이 같아 모든 글꼴을 받는다.
  - `document.fonts`에서 `loaded`인 글꼴만 넣기: 보태기 흐름의 앞 화면이 받은 `rest` 파일까지 12개가 들어간다. WebKit(Windows Playwright)에서는 `document.fonts.ready`가 끝나지 않았다.
  - `document.fonts.load(font, text)`: `core`와 `rest`의 `unicode-range`가 겹쳐 둘 다 고를 것으로 보여 쓰지 않았다(실행해 확인하지 않음).

## 해결

- `src/utils/getUsedFontCSS.ts`: 카드의 글자를 요소별 패밀리·굵기로 읽고, `unicode-range`에 맞는 `@font-face`만 골라 글꼴 파일을 data URL로 넣는다. 범위가 겹치면 CSS 규칙대로 뒤에 선언한 것을 고른다. 같은 굵기가 없으면 그 패밀리의 모든 굵기를 넣는다. 글꼴을 못 받으면 이미지 생성은 계속하고 대체 글꼴로 그린다.
- `src/utils/saveNodeAsImage.ts`: 위 결과를 `toSvg`의 `fontEmbedCSS`로 넘긴다. 상품 사진용 `cacheBust`는 그대로다.
- 이 유틸을 쓰는 저장·공유 화면 전부(완료, 펀딩 개설 완료, 서프라이즈 준비 완료, 감사 카드)에 적용된다.

## 개선 결과

| 지표                                                     | 개선 전             | 개선 후             | 측정 도구                   |
| -------------------------------------------------------- | ------------------- | ------------------- | --------------------------- |
| "공유하기" 클릭 → 공유창 호출                            | 10.24s              | 1.71s               | Playwright, 클릭 기준 시간  |
| 공유창 호출 시 `userActivation.isActive`                 | `false` 6/6         | `true` 6/6          | 위와 같음                   |
| "완료하기" 뒤 글꼴 요청                                  | 17건                | 4건                 | `performance` resource 항목 |
| 그중 캐시를 피해 다시 받은 글꼴                          | 16개 1,655KB        | 0개                 | 위와 같음                   |
| 가장 긴 long task                                        | 581ms               | 384ms               | `PerformanceObserver`       |
| 이미지에 넣는 글꼴 CSS (완료 카드)                       | 16개 2,233KB        | 3개 197KB           | 브라우저에서 두 방식 비교   |
| URL 전환 / 자랑 카드 / "공유하기" 버튼 ("완료하기" 기준) | 1.01 / 2.21 / 4.44s | 1.02 / 2.21 / 4.45s | Playwright (변화 없음)      |

측정 조건: 개선 전은 `c693b9a`, 개선 후는 여기에 위 두 파일만 반영. 저장소를 임시 폴더에 복사해 MSW를 끈 운영 빌드(API는 로컬 대역, 지연 50ms), `next start`, Playwright Chromium 모바일 뷰포트, 지연 150ms·1.6Mbps·CPU 4배, 3회씩 2차례(6회) 중앙값. 상품 사진은 로컬 26KB JPG, `navigator.canShare`·`navigator.share`는 가짜 함수.

화면 확인: `local()` 글꼴을 제거하고 기존 방식(모든 글꼴)과 새 방식의 이미지를 픽셀 비교(채널 차이 32 초과)했다. Chromium·WebKit에서 완료 카드, 드문 글자("똠햏", "뷁")를 넣은 카드, A2Z 400~700과 BotemSans 400~900을 모두 쓴 노드 모두 차이 0픽셀이었다. 글꼴을 넣지 않은 대조군은 6.8만~27.6만 픽셀이 달랐다. WebKit 이미지에 상품 사진이 포함되는 것도 확인했다.

## 남은 한계

- 실기기(iOS Safari·Android Chrome), 배포 환경, 실제 공유창, 회원·금액 보태기 흐름은 미측정.
- 펀딩 개설 완료·서프라이즈 준비 완료·감사 카드 화면은 실제로 열어 저장해 보지 않았다(글꼴 선택은 위 합성 노드 비교로 확인).
- 측정 PC에는 Pretendard가 설치돼 있어 화면은 `local()`로 그렸고, 이미지 생성 때 `core` 파일 2개(113KB)를 처음 내려받았다. 웹폰트로 화면을 그리는 기기에서는 캐시를 쓸 것으로 보이나 재지 않았다.
- 드문 글자가 있는 굵기는 `rest` 파일(80~260KB)이 더 들어간다.
- `@media`·`@layer` 안의 `@font-face`와 다른 출처의 스타일시트는 보지 않는다. 지금은 해당하는 글꼴이 없다.
- 상품 사진은 계속 캐시 없이 다시 받고, 생성 중 0.5초 디코딩 대기(`IMAGE_DECODE_WAIT_MS`)가 남는다.
- "공유하기" 버튼이 늦게 뜨는 것은 디자인 타임라인이라 바꾸지 않았다. 완료 화면 전환 대기는 별도 작업(`router.prefetch`)이다.
