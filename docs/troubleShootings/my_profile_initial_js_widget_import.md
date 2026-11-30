# 내 프로필 첫 화면에 날짜 선택 코드가 실리던 문제

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 브랜치 `refactor/255-home-performance`, `src/widgets/user/MyProfileContainer.tsx`, `src/widgets/auth/ProfileCheckContainer.tsx`, `src/constants/profileImage.ts`, `next.config.ts`

## 문제 상황

CI Lighthouse(MSW 빌드)에서 `/home` 57, `/my/profile` 76, `/friends` 78점이 나왔다. 로그인 뒤 페이지의 성능 점수가 낮은 원인을 찾고, 실제 서비스에도 해당하는 첫 화면 JS를 줄이기로 했다.

## 과정

1. **측정 빌드의 왜곡부터 걸렀다.** MSW 빌드는 목 응답에 `delay()`(0.3~1초)를 넣는다. 측정 빌드에서만 지연을 빼는 `mockDelay`를 만들어 재 봤지만 효과는 측정 오차 수준이었다. `/home` LCP는 7,380 → 7,085ms, `/my/profile`은 5,432 → 5,433ms였다. 그래서 되돌렸다.
2. **점수를 깎는 진짜 요인을 확인했다.**
   - 측정 빌드의 가장 큰 첫 화면 청크(전송 252KB)가 msw·faker·목 핸들러 묶음이다. `MswInit`은 이 코드를 받고 서비스워커가 뜰 때까지 화면을 그리지 않는다.
   - `/home`의 LCP 사진은 외부 목 이미지 서버(picsum.photos)에서 온다. 14~22KB 사진 한 장에 2.7~3.6초가 걸렸다.
   - `/my/profile`의 LCP는 사진이 아니라 "이름" 텍스트다. 실제 그리기 지연은 0.37초뿐이다. 그런데 Lighthouse의 느린 모바일 시뮬레이션에서는 첫 화면 JS를 받는 시간이 그대로 LCP에 더해져 5.4초가 됐다.
3. **실제 빌드(MSW 없음)의 첫 화면 JS를 `next analyze`로 나눴다.** `/my/profile`이 462KB로 가장 컸다. 다른 페이지에 없는 react-day-picker(19.4KB)와 date-fns(11.0KB)가 들어 있었다.
4. **처음에는 닫힌 수정 시트 3개를 `next/dynamic`으로 뺐다.** 그런데 462 → 459KB로 거의 그대로였다. 분석 데이터의 import 그래프를 역추적하니 다른 경로가 있었다. `MyProfileContainer`가 이미지 형식·용량 상수 두 개를 가져오려고 `ProfileCheckContainer`(회원가입 프로필 확인 화면 전체)를 import하고 있었다. 그 컨테이너가 `SelectBox` → `DatePickerPopover` → react-day-picker까지 끌고 왔다. 이 상수는 같은 브랜치의 `65b664b`에서 "쓰는 파일로 옮긴다"며 컨테이너에 넣은 것이었다.
5. **Sentry도 확인했다.** Sentry는 전 페이지에서 약 77KB다. 설치된 v11은 Turbopack 빌드에서도 `bundleSizeOptimizations`를 `compiler.define`으로 적용한다(`maybeSetTurbopackTreeshakeDefines`). 그중 `excludeTracing`은 Sentry Web Vitals 수집까지 꺼지기 때문에 쓰지 않았다. Web Vitals는 실제 사용자 성능의 원본이다.
6. **framer-motion `LazyMotion` 전환은 실험만 했다.** esbuild로 minify + gzip해 비교했다(react 제외).

   | 구성 | gzip |
   | ---- | ---- |
   | `motion` 전체 | 46KB |
   | `LazyMotion` + `m` 뼈대 | 8KB |
   | 뼈대 + `domAnimation` | 35KB |
   | 뼈대 + `domMax` | 49KB |

   기능을 비동기로 받으면 기능이 도착할 때까지 애니메이션이 멈춘다. 그러면 `initial={{ x: "100%" }}`로 슬라이드해 들어오는 화면이 그동안 비어 보인다. 동기로 받으면 페이지당 11KB만 준다. `/home`은 캐러셀 드래그·layout 애니메이션 때문에 `domMax`가 필요해 이득이 없다. 56개 파일을 고칠 만한 이득이 아니라서 보류했다.

## 해결

- `src/constants/profileImage.ts`: `ALLOWED_PROFILE_IMAGE_TYPES`·`MAX_PROFILE_IMAGE_SIZE_BYTES`를 위젯 컨테이너에서 빼 여기에 둔다. `MyProfileContainer`·`ProfileCheckContainer`가 모두 여기서 가져온다.
- `MyProfileContainer.tsx`: 이름·생일 수정 시트와 연결된 계정 시트를 `next/dynamic`(`ssr: false`)으로 바꾸고, 처음 열 때 마운트한다. 한 번 열면 닫힘 애니메이션을 위해 계속 둔다(홈 `FundingOpenSheet`와 같은 방식).
  - 생일 시트도 `SelectBox`를 정적 import해서, 상수 분리만으로는 날짜 선택이 다시 실린다. 그래서 두 변경이 함께 있어야 효과가 난다.
- `next.config.ts`: `bundleSizeOptimizations: { excludeDebugStatements: true }`로 Sentry SDK 디버그 로그 코드를 뺀다.

## 개선 결과

| 지표 (`/my/profile`) | 개선 전 | 시트 지연 로딩만 | + 상수 분리 | + Sentry 디버그 제거 | 측정 도구 |
| -------------------- | ------- | ---------------- | ----------- | -------------------- | --------- |
| 첫 화면 JS, 실제 빌드 (압축) | 462KB | 459KB | **405KB** | 403KB | `next analyze` (모듈별 압축 크기 합) |
| 첫 화면 JS, MSW 빌드 | 610KB | 611KB | **572KB** | 571KB | Lighthouse 13.6 (network-requests) |
| 쓰지 않는 JS | 194KB | 190KB | 168KB | 167KB | 〃 (unused-javascript) |
| LCP (중앙값) | 5,432ms | 5,574ms | **5,143ms** | 5,127ms | 〃 |
| Performance (3회) | 100 / 79 / 80 | 79 / 79 / 79 | 81 / 81 / 80 | 100 / 81 / 81 | 〃 |

| 지표 (Sentry 디버그 제거) | 개선 전 | 개선 후 | 측정 도구 |
| ------------------------- | ------- | ------- | --------- |
| Sentry 4개 패키지 (페이지당, 압축) | 76.9KB | 75.0KB | `next analyze` |
| `/home` 첫 화면 JS, 실제 빌드 | 433KB | 431KB | 〃 |
| `/friends` 첫 화면 JS, 실제 빌드 | 411KB | 409KB | 〃 |

상수 분리와 시트 지연 로딩을 함께 적용해 `/my/profile` 첫 화면 JS를 57KB(12%) 줄였다. LCP는 약 290ms(5%) 줄었다. Sentry 디버그 제거는 페이지당 약 2KB로 측정 오차 수준이다. 위험이 없는 설정이라 유지했다.

측정 조건

- 로컬 macOS. MSW production 빌드(`NEXT_PUBLIC_MSW_ENABLED=1`, `NEXT_PUBLIC_MSW_LIGHTHOUSE=1`)에 `Cookie: isLoggedIn=true`를 붙여 단계마다 3회 쟀다. Lighthouse 기본 모바일 시뮬레이션(RTT 150ms, 1.6Mbps, CPU 4배 감속)을 썼다.
- "개선 전"은 `f857c72`다. `/home`·`/friends`의 Sentry 단계 비교는 같은 커밋의 측정을 기준으로 했다.
- 실제 빌드 크기는 MSW 플래그 없이 `next analyze --output`로 뽑은 스냅샷을 라우트별 초기 청크(async 그룹 제외)로 모아 합산했다. 모듈별 압축 크기의 합이라 실제 전송량과 조금 다를 수 있다. 같은 방법끼리만 비교한다.
- `/my/profile` 개선 전 1회차(100점, LCP 1,227ms)는 LCP 텍스트가 JS 전에 그려진 회차라 중앙값에서 빠졌다. 측정 빌드의 Performance는 회차마다 100과 80 안팎을 오간다.
- 기능 확인: `MyProfileContainer` 단위 테스트에 "열기 전에는 시트를 마운트하지 않는다"를 추가했다. 기존 시트 열림 테스트는 비동기 로딩을 기다리게 바꿨다(user·auth 위젯 69건 통과). 실기기에서 시트 첫 열림 지연은 **미측정**이다.

## 남은 한계

- 측정 빌드의 성능 점수는 msw·faker 청크와 외부 목 이미지 서버 때문에 절대값으로 읽을 수 없다. 같은 빌드에서도 회차마다 79점과 100점을 오간다. 측정 사진을 로컬 파일로 고정하고 점수 대신 지표 예산을 거는 개선은 별도 이슈로 뺐다.
- 위젯 컨테이너에서 상수·타입을 export하면 가져다 쓰는 화면이 그 컨테이너의 의존성을 통째로 싣는다. 이번 사례는 같은 브랜치의 상수 정리(`65b664b`)가 만든 회귀였다. 다른 컨테이너 export도 같은 문제가 있는지는 미확인이다.
- framer-motion(약 46KB gzip)과 Sentry(약 75KB)는 여전히 전 페이지 첫 화면에 실린다. Sentry 초기화를 늦추는 방법은 초기 에러 수집 범위와 바꿔야 해 팀 합의가 필요하다.
