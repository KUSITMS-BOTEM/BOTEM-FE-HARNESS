# 측정 빌드의 목 청크에서 faker를 빼 LCP 왜곡 줄이기 (inlineCss는 되돌림)

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 브랜치 `refactor/255-home-performance`, `src/mocks/mockImageUrl.ts`, `src/lib/MswInit.tsx`, `next.config.ts`

## 문제 상황

CI Lighthouse(MSW 빌드, CPU 1.1배)에서 `/home` 75, `/friends` 81, `/my/profile` 82점이 나왔다. 세 페이지 모두 감점은 거의 LCP 하나에서 났다(LCP 점수 0.14 / 0.24 / 0.30). 나머지 지표는 거의 만점이었다.

## 과정

1. **CI 리포트에서 가장 큰 JS를 확인했다.** 전송 252KB(압축 해제 700KB)짜리 청크가 세 페이지에 모두 있었다. 로컬 빌드에서 열어 보니 `faker`가 558번 나오는 MSW 목 청크였다.
2. **이 청크가 LCP를 막는 경로를 확인했다.** `MswInit`은 `worker.start()`가 끝날 때까지 자식을 `null`로 렌더링한다. 그래서 데이터로 그리는 요소는 다음 순서를 다 거친다. 메인 JS → 목 청크(동적 import) → 서비스 워커 등록 → API → 렌더링.
   - `/my/profile`은 실제로 그려진 시각이 3회 모두 약 0.38s였다. 그런데 시뮬레이션 LCP는 1.2s와 5.1s로 갈렸다. LCP 요소가 처음부터 보이는 "이름"이면 1.2s, 데이터로 그리는 프로필 주소이면 5.1s였다.
   - `/friends`도 LCP 요소가 정적 문구("보탬에 친구와 함께해요!")인지, 목록 문구("하린 · 위시 4개")인지에 따라 100점과 81점을 오갔다.
3. **faker를 어디에 쓰는지 찾았다.** `faker.image.urlPicsumPhotos` 16곳(파일 3개)뿐이었다. picsum 사진 주소 하나 때문에 faker 전체가 브라우저 목 청크에 실리고 있었다.
4. **실제 운영에도 효과가 있을 후보로 `experimental.inlineCss`를 시험했다.** 렌더링을 막는 CSS 1개(24KB, 예상 절감 150~315ms)를 없애려는 시도였다. 결과는 아래 「개선 결과」의 2단계 표와 같이 나빠져서 되돌렸다.

## 해결

- `src/mocks/mockImageUrl.ts`: `mockPicsumUrl(width, height)`가 `https://picsum.photos/seed/{무작위}/{w}/{h}`를 직접 만든다. 목 파일 3개(`mockRecommendedProducts.ts`, `homeService.msw.ts`, `fundingService.msw.ts`)의 faker 호출을 이 함수로 바꾸고 faker import를 없앴다.
- 실제 운영 번들에는 목 코드가 없으니 사용자 성능은 바뀌지 않는다. **측정 빌드를 운영 조건에 가깝게 맞춘 변경**이다.
- `experimental.inlineCss`는 되돌렸다.
- 3단계: 홈이 쓰는 목 사진(추천 상품 6장, 참여자 프로필 2장)을 `public/mocks/`의 정적 JPEG로 바꿨다(`mockStaticImageUrl`). 비교가 공정하도록 picsum 사진과 비슷한 용량(400px 22~26KB, 48px 약 1.3KB)으로 만들었다.
  - 화면이 사진 주소를 `isValidUrl`(절대 URL만 허용)로 걸러서, 상대 경로가 아니라 `window.location.origin`을 붙인 절대 주소를 준다. 서버(msw/node)는 origin을 몰라 `http://localhost:3000`을 쓴다.
  - 펀딩 화면의 160·72px 사진은 picsum 그대로 둔다.
  - 이후 변경: `public/mocks/`를 지우고 번들 에셋(`src/assets/images`의 `GIFT-1(lime).webp`·`cat.jpg`)을 가리키는 `MOCK_PRODUCT_IMAGE_URL`·`MOCK_PROFILE_IMAGE_URL`로 바꿨고 `mockStaticImageUrl`은 비공개가 됐다. 상품·프로필이 모두 같은 이미지 한 장이라 같은 URL은 한 번만 받아지므로, 위 측정 수치는 이 변경 이전(사진 8장) 기준이다.

## 개선 결과

1단계 — faker 제거 (3회 중앙값, 괄호는 실행별 점수)

| 지표              | 페이지        | 개선 전           | 개선 후            | 측정 도구                          |
| ----------------- | ------------- | ----------------- | ------------------ | ---------------------------------- |
| 첫 화면 JS 전송량 | `/home`       | 592KB             | **434KB**          | Lighthouse 13.6 (network-requests) |
| 〃                | `/friends`    | 575KB             | **418KB**          | 〃                                 |
| 〃                | `/my/profile` | 571KB             | **413KB**          | 〃                                 |
| MSW 목 청크       | 공통          | 252KB             | **95KB**           | 〃                                 |
| LCP               | `/home`       | 6,779ms           | **6,163ms**        | 〃                                 |
| 〃                | `/friends`    | 1,227ms           | 1,227ms            | 〃                                 |
| 〃                | `/my/profile` | 5,122ms           | **4,345ms**        | 〃                                 |
| Performance       | `/home`       | 75 (72·75·75)     | 75 (75·78·75)      | 〃                                 |
| 〃                | `/friends`    | 100 (100·100·100) | 100 (100·100·100)  | 〃                                 |
| 〃                | `/my/profile` | 81 (100·81·81)    | **85** (85·100·85) | 〃                                 |

2단계 — `inlineCss` 추가 (1단계 대비, 되돌림)

| 지표        | 페이지        | 1단계   | inlineCss      | 측정 도구                          |
| ----------- | ------------- | ------- | -------------- | ---------------------------------- |
| HTML 전송량 | 공통          | 3KB     | **74KB**       | Lighthouse 13.6 (network-requests) |
| FCP         | `/friends`    | 1,227ms | 1,401ms        | 〃                                 |
| 〃          | `/my/profile` | 1,229ms | 1,404ms        | 〃                                 |
| Performance | `/home`       | 75      | 75 (77·75·73)  | 〃                                 |
| 〃          | `/friends`    | 100     | 83 (100·80·83) | 〃                                 |
| 〃          | `/my/profile` | 85      | 83 (82·83·99)  | 〃                                 |

CSS 요청은 사라졌다. 하지만 Next 문서의 제약대로 CSS가 `<style>`과 RSC payload에 한 번씩 들어가 HTML이 커졌다. 느린 4G 시뮬레이션에서는 이 비용이 CSS 요청 하나를 없앤 이득보다 컸다. `/friends`가 83점으로 떨어진 데는 LCP 요소가 실행마다 바뀌는 불안정성도 겹쳐 있다.

3단계 — 홈 목 사진을 정적 파일로 (`/home`, 1단계 대비)

| 지표                      | 1단계                      | 정적 사진              | 측정 도구                          |
| ------------------------- | -------------------------- | ---------------------- | ---------------------------------- |
| LCP 사진 받는 시간 (실측) | 1,940~2,753ms              | **4~5ms**              | Lighthouse 13.6 (network-requests) |
| LCP                       | 6,163ms                    | **5,686ms**            | 〃                                 |
| Speed Index               | 4,091ms                    | **1,501ms**            | 〃                                 |
| Performance               | 75 (75·78·75)              | **79** (79·79·79)      | 〃                                 |
| LCP 구간 (1회차)          | 요청 전 1,027 / 받기 2,753 | 요청 전 1,113 / 받기 5 | 〃 (lcp-breakdown-insight)         |

사진을 받는 시간은 거의 사라졌다. 하지만 시뮬레이션 LCP는 5.7s로 남았다. 사진 주소를 API 응답 뒤에야 알게 되는 구조라서, LCP가 여전히 메인 JS → 목 청크 → 서비스 워커 → API 순서를 기다린다(요청 전 지연 약 1.1s, 실측 기준).

측정 조건

- 로컬 macOS. MSW production 빌드(`NEXT_PUBLIC_MSW_ENABLED=1`, `NEXT_PUBLIC_MSW_LIGHTHOUSE=1`)에 `Cookie: isLoggedIn=true`를 붙여 페이지마다 3회 쟀다. Lighthouse 기본 모바일 시뮬레이션(RTT 150ms, 1.6Mbps, CPU 4배 감속)을 썼다.
- "개선 전"은 `1540abe`다.

## 남은 한계

- `/home`은 3단계 뒤에도 LCP 5.7s(79점)다. 남은 시간은 첫 화면 JS(434KB)와 `MswInit` 대기, 그리고 API 뒤에 사진 주소를 아는 순서에서 나온다. 목 응답 `delay()`를 빼 보는 시도는 이미 효과가 없었다(my_profile_initial_js_widget_import).
- `public/mocks/`의 사진 8장(약 147KB)은 운영 배포에도 정적 파일로 올라간다. 요청하지 않으면 받지 않는다.
- `/my/profile`·`/friends`는 LCP 요소가 정적 문구인지 데이터 문구인지에 따라 점수가 크게 갈린다. 남은 목 청크(95KB, msw 본체와 핸들러)와 `MswInit`의 대기는 그대로다.
- CI 점수(CPU 1.1배)로는 다시 재지 않았다(미측정). PR의 Lighthouse CI 결과로 확인한다.
