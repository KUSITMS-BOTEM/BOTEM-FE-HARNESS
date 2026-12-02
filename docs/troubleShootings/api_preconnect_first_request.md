# 로그인 화면에서 API 서버 연결을 미리 열어 첫 요청 대기 줄이기

- 분류: 최적화
- 날짜: 2026-12-03
- 관련: 브랜치 `chore/308-lighthouse-ci-add-pages`, `src/app/(afterLogin)/layout.tsx`

## 문제 상황

`/home`의 Lighthouse Performance가 78, LCP가 5.7s였다(MSW 빌드). 첫 카드 사진은 「JS 실행 → `reissue` → 홈 API → 사진」 순서를 기다린다. 첫 API 요청은 JS가 실행된 뒤에야 DNS·TCP·TLS 연결을 시작했다.

## 과정

1. **요청 순서**: `reissue` 뒤의 홈 API 5개는 이미 동시에 나간다. 더 합칠 요청은 없었다.
2. **번들**: `next analyze`로 본 홈 초기 JS에서 홈 위젯 코드는 약 22KB뿐이다. 나머지는 next·react 218KB, Sentry 약 80KB, 모션 약 70KB다(모듈별 압축 크기 합).
3. **고른 기법**: `preconnect`. Sentry 지연 초기화는 로드 전 에러와 일부 Web Vitals를 놓칠 수 있어 팀 합의가 필요해 이번에 하지 않았다.
4. **측정 함정**: MSW 빌드는 실서버에 연결하지 않아 효과가 안 보인다. 그래서 실제 빌드(`NEXT_PUBLIC_API_BASE_URL=https://api.botem.me`)로 쟀다. 처음에는 Playwright 기본 브라우저로 쟀는데 유무 차이가 없었다(53 / 53ms). Chrome 네트워크 로그를 보니 preconnect 연결이 아예 열리지 않았다. 실제 Chrome에서 `page.route`로 문서를 가로채도 같았다. 가로채기를 없애고 Playwright 기본 옵션을 모두 빼자(`ignoreDefaultArgs: true`) 작동했다. 둘 중 무엇이 막았는지는 나눠 확인하지 않았다.
5. **중간의 timeout**: 적용 뒤 첫 30회 측정(기본 브라우저)에서 12~20번째가 연속으로 2.5초 timeout이 났다. 원인은 확정하지 못했다. 이 브라우저는 preconnect를 실행하지 않았고, 이후 교차 측정 100회(기본 브라우저 40회, 실제 Chrome 60회)에서는 0회였다.

## 해결

`(afterLogin)` 레이아웃에서 렌더 중에 `preconnect(API_BASE_URL, { crossOrigin: "use-credentials" })`를 부른다. 서버 렌더에서 응답의 `Link` 헤더로 나간다. API 요청이 쿠키를 포함하므로 `use-credentials`로 지정했다.

## 개선 결과

| 지표                                                | 개선 전   | 개선 후             | 측정 도구       |
| --------------------------------------------------- | --------- | ------------------- | --------------- |
| 첫 API 요청(`reissue`) 시작 → 응답 (중앙값, 30회씩) | 61.5ms    | **15.5ms**          | Chrome + CDP    |
| 〃 사분위 범위                                      | 59~92.5ms | 13.75~54.25ms       | 〃              |
| 페이지 시작 → 첫 API 응답 (중앙값)                  | 453ms     | **422ms**           | 〃              |
| Performance (`/home`, MSW 빌드, 3회)                | 78        | 78                  | Lighthouse 13.6 |
| LCP (〃)                                            | 5,719ms   | 5,699ms (오차 범위) | 〃              |
| TBT / CLS (〃)                                      | 57ms / 0  | 69ms / 0            | 〃              |
| 첫 화면 JS (〃)                                     | 436KB     | 436KB               | 〃              |

측정 조건

- 「개선 전」 Lighthouse는 `32111b6`이다.
- 연결 측정은 개선 후 빌드 하나를 로컬 프록시로 열고, 「개선 전」은 프록시가 preconnect 헤더·태그를 빼고 클라이언트 삽입도 막은 조건이다. 두 조건을 번갈아 쟀다. 매회 새 프로필, CPU 4배 감속, 네트워크 제한 없음, 로컬 macOS.
- localhost origin은 운영 서버가 403으로 답하고 CORS에 막힌다. 그래서 「응답」은 CORS 실패가 확정된 시각이다. 로그인한 사용자의 전체 흐름은 재지 않았다.
- 단위 테스트 433개 파일 3,505건 통과.

## 남은 한계

- **Lighthouse 점수는 오르지 않았다.** MSW 빌드의 LCP는 첫 화면 JS(436KB, 이 중 MSW 청크 95KB)와 「JS → API → 사진」 순서가 좌우한다.
- 모바일 회선과 운영 배포에서의 효과는 **미측정**이다. 왕복 시간이 길수록 절약 폭이 커질 것으로 예상한다. 배포 뒤 Sentry Web Vitals로 확인한다.
- 네트워크 로그에서 연결이 2번 열렸다(문서 응답 때 1번, hydration 때 1번). API가 HTTP/1.1이라 이어지는 동시 요청이 남는 연결을 쓸 수 있지만, 확인하지는 않았다.
- 후속: Sentry 지연 초기화는 [sentry_deferred_init.md](sentry_deferred_init.md)에서 이어서 측정했다.
