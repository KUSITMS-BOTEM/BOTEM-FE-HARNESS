# 쓰지 않는 Geist 폰트가 만들던 렌더 차단 CSS 제거

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #257, 브랜치 `refactor/257-onboarding-performance`, `src/app/layout.tsx`, `src/app/globals.css`

## 문제 상황

랜딩(`/`)에 렌더 차단 CSS가 2개 있었다. Lighthouse 추정 지연은 메인 CSS(전송 21.7KB) 약 455ms, `next/font/google`이 만든 Geist용 CSS(1.3KB) 약 155ms였다. Geist woff2 2개(약 52KB)도 우선순위 High로 preload됐다.

## 과정

- `@import` 정리: 빌드가 `@import`를 한 파일로 합치고 있어 요청 수가 줄지 않으므로 제외했다.
- 미사용 utility 제거: 메인 CSS의 utility 규칙 1652개 중 `src`에 문자열이 그대로 없는 것은 22개(약 1.6KB)뿐이라 대상이 아니었다.
- Geist: `create-next-app` 기본 코드가 `--font-sans`에 연결해 `html`에만 적용됐다. `body`가 `font-family: Arial`로 덮어쓰고 `font-sans`·`font-mono` 클래스나 `code`·`pre` 태그도 없어, 글자를 그리는 곳이 없었다.
- `experimental.inlineCss`: 남는 차단 요청까지 없앨 수 있지만 실험 기능이고 전 페이지에 적용되며, HTML이 커지고 CSS를 따로 캐시하지 못해 적용하지 않았다.

## 해결

`layout.tsx`의 `Geist`·`Geist_Mono` 선언과 `html`의 변수 클래스, `globals.css`의 `--font-sans`·`--font-mono`를 삭제했다.

## 개선 결과

| 지표                | 개선 전   | 개선 후 | 측정 도구       |
| ------------------- | --------- | ------- | --------------- |
| Performance         | 0.546     | 0.562   | Lighthouse 12.8 |
| FCP                 | 4509ms    | 4357ms  | Lighthouse 12.8 |
| LCP                 | 6911ms    | 6578ms  | Lighthouse 12.8 |
| TBT                 | 431ms     | 412ms   | Lighthouse 12.8 |
| 렌더 차단 CSS       | 2개       | 1개     | Lighthouse 12.8 |
| 전송량 (그중 폰트)  | 1020KB (673KB) | 967KB (621KB) | Lighthouse 12.8 |

측정 조건: `pnpm build` → `next start -p 3000` → Lighthouse 모바일 기본값 5회 평균. 측정 PC에 Pretendard가 설치돼 있어, 전후 모두 빌드 산출물의 `@font-face`에서 `local('Pretendard …')` 항목을 지우고 측정했다.

- 이 처리를 하지 않으면 Pretendard를 내려받지 않아 같은 코드가 Performance 0.764·전송량 495KB로 나온다. 설치 폰트가 있는 PC의 수치는 대조군으로 쓰지 않는다.
- 최종 화면 스크린샷 전후 비교는 랜딩만 했다. 다른 페이지의 화면은 `미측정`.

## 남은 한계

- 메인 CSS 1개는 여전히 렌더를 막는다(Lighthouse 추정 약 303ms).
- 점수 개선 폭은 작다. 랜딩은 Pretendard Medium·SemiBold 2개(약 537KB)를 내려받아, 전송량에서 가장 큰 비중이다.
