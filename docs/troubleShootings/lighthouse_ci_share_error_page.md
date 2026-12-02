# Lighthouse CI가 공유 페이지 대신 오류 화면을 재던 문제와 새 측정 화면의 기준값

- 분류: 트러블슈팅
- 날짜: 2026-12-03
- 관련: 이슈 #308, 브랜치 `chore/308-lighthouse-ci-add-pages`, `.github/workflows/lighthouse.yml`, `lighthouserc.mock.json`, `lighthouserc.guest.json`, `src/apis/funding/fundingService.msw.ts`, `src/mocks/requireAccessTokenHandler.ts`

## 문제 상황

Lighthouse CI에 `/wish/recommended`, 선물 인증 결과(`/share/{key}/gift`), 위시 프로필 초대 링크(`/share/profile/{key}`)를 추가하려고 했다. 준비하면서 이미 재고 있던 `/share/12`가 실제 화면이 아니라는 것을 발견했다. PR #301의 점수는 성능 100, 권장사항 96이었다.

## 과정

1. **오류 화면 확인.** PR #301·#320·#322의 CI 리포트 3건 모두 LCP 요소가 "요청을 마치지 못했어요. 잠시 후 다시 시도해 주세요"였고, 콘솔에 React 오류 #441이 있었다. HTTP 상태는 200이라 점수만 보면 정상처럼 보였다.
2. **원인.** CI에는 환경 변수 파일이 없어 `NEXT_PUBLIC_API_BASE_URL`이 빈 값이다. 서버 컴포넌트의 Node fetch는 상대 경로를 받지 못해 msw/node가 가로채기 전에 실패한다. E2E에서 같은 증상을 커밋 `3d3b2aa`로 고쳤지만 `lighthouse.yml`은 빠져 있었다. 원인은 이 선례와 코드로 판단했다. API 주소 없는 로컬 빌드로 재현하지는 않았다.
3. **인증 결과 화면.** 인증 완료 기록이 브라우저 localStorage에만 있어 서버 목과 Lighthouse가 쓸 수 없었다.
4. **비회원 측정.** 측정 빌드의 401 재현 목은 토큰 없는 요청을 모두 막는다. 공개 API인 위시 프로필 조회까지 401 → 재발급 → 재시도를 거치게 되어, 실제 비회원에게 없는 왕복이 섞인다(코드로 확인, 수정 전 측정은 하지 않음).

## 해결

- `lighthouse.yml`의 MSW 빌드에 `NEXT_PUBLIC_API_BASE_URL=https://api.botem.test`를 넣었다. `playwright.config.ts`와 같은 값이다. 실제 빌드(`/`)는 그대로 빈 값이다.
- 공유 조회 목에 처음부터 인증이 끝난 펀딩 `MOCK_GIFT_VERIFIED_FUNDING_ID`(92)를 추가했다.
- `requireAccessTokenHandler`가 `GET /api/wish-profiles/*`는 통과시킨다.
- `lighthouserc.mock.json`에 `/wish/recommended`와 `/share/92`를 추가했다.
- 쿠키 없는 `lighthouserc.guest.json`에 `/share/profile/2`와 `/share/92`를 두고 matrix에 추가했다.

## 개선 결과

### `/share/12`가 측정하는 화면

| 지표      | 개선 전        | 개선 후       | 측정 도구                                  |
| --------- | -------------- | ------------- | ------------------------------------------ |
| LCP 요소  | 오류 안내 문구 | 달성률 "40%"  | 전: CI 리포트 3건, 후: 로컬 Lighthouse 3회 |
| 콘솔 오류 | React #441     | 없음          | 위와 같음                                  |

개선 후 CI 값은 **미측정**이다. PR의 Lighthouse 코멘트에서 리포트를 열어 LCP 요소를 확인한다. 전후 점수는 잰 화면과 환경이 달라 비교하지 않는다.

### 기준값 (로컬, 3회 중앙값)

| 화면                         | 방문자 | Performance | LCP     | FCP     | TBT  | CLS   | JS    | LCP 요소                  |
| ---------------------------- | ------ | ----------- | ------- | ------- | ---- | ----- | ----- | ------------------------- |
| `/wish/recommended`          | 회원   | 79          | 5,171ms | 1,227ms | 38ms | 0     | 414KB | 상품 사진                 |
| `/share/92` → `/gift`        | 회원   | 81          | 4,858ms | 1,365ms | 76ms | 0     | 459KB | 선물 도착 인증 사진       |
| `/share/92` → `/gift`        | 비회원 | 85          | 4,382ms | 1,362ms | 0ms  | 0     | 459KB | 선물 도착 인증 사진       |
| `/share/profile/2`           | 비회원 | 83          | 4,790ms | 905ms   | 0ms  | 0     | 430KB | "로그인하면 볼 수 있어요" |
| `/share/12` (기존 측정 화면) | 회원   | 99          | 1,365ms | 1,365ms | 62ms | 0.001 | 459KB | 달성률 "40%"              |

- 조건: 커밋 `57cdd6d` + 이 브랜치의 커밋 전 변경, MSW production 빌드(`NEXT_PUBLIC_API_BASE_URL=https://api.botem.test` 포함), Lighthouse 13.6.0 모바일·simulate·CPU 4배, 3200번 포트.
- 이번 작업은 기준값만 남긴다. 성능 개선은 하지 않았다.
- `/share/92`는 회원·비회원 6회 모두 `finalDisplayedUrl`이 `/share/92/gift`였다.

## 남은 한계

- `/share/92`는 클라이언트에서 이동해 `finalUrl`이 `/share/92`로 남는다. lhci가 `finalUrl`로 묶으므로 PR 코멘트에도 `/gift`가 아니라 `/share/92`로 표시될 것이다.
- 로컬의 비회원 `/share/92`는 인증 사진을 3200번이 아니라 `localhost:3000`(dev 서버)에서 받았다. 서버 목의 정적 사진 주소가 3000번 고정이기 때문이다(`src/mocks/mockImageUrl.ts`). 3000번 서버가 없으면 사진이 뜨지 않는다. CI는 3000번으로 띄워 해당하지 않는다.
- `/share/12`는 상품 사진을 외부 서버(picsum)에서 받는다. 이번 측정에서는 LCP 요소가 아니었다.
- `/share/12`의 SEO는 91점이다(`meta-description` 없음 판정). 원인은 확인하지 않았다.
- `/wish/recommended`와 `/share/profile/2`의 접근성 96점은 색 대비 때문이다([결정 기록](../decisions/a11y_color_contrast_excluded.md)).
- 점수가 높고 HTTP 200이어도 오류 화면일 수 있다. 측정 URL을 추가하면 리포트의 LCP 요소와 `finalDisplayedUrl`을 확인한다.
