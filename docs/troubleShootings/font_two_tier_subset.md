# 폰트를 문구 글자와 나머지로 나눠 전송량 감소 (Pretendard·A2Z)

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #257, 브랜치 `refactor/257-onboarding-performance`, `src/assets/fonts/build-subset.mjs`, `src/assets/fonts/legacyKern.mjs`, `src/app/globals.css`

## 문제 상황

랜딩(`/`)이 한글 2,350자를 담은 서브셋을 통째로 내려받았다. Pretendard Medium·SemiBold는 각 약 262KB로 폰트가 전송량의 대부분이었고, LCP 요소인 A2Z SemiBold 제목도 약 98KB 파일 전체를 받았다. 그런데 프로젝트 화면 문구에 쓰이는 한글은 443자뿐이었다.

## 과정

### Pretendard

- `pretendard-dynamic-subset.css`: `@font-face`가 828개라 렌더 차단 CSS가 커져 점수가 떨어졌다(이전 시도, 원복).
- 문구 글자만 남기기: 이름·상품명·편지 같은 사용자 데이터에는 어떤 글자든 올 수 있어, 빠진 글자가 다른 글꼴로 섞여 보인다.
- 굵기 제거: 쓰지 않는 100·200·300·800은 원래 내려받지 않아 전송량 효과가 없다. 정리 차원으로만 뺐다.

### A2Z

- Pretendard와 같은 방식으로 문구 글자(`core`)와 나머지(`rest`)로 나눴다. A2Z는 npm 패키지가 없어 저장소의 기존 서브셋을 원본(`A2Z/source/`)으로 둔다.
- Chromium에서 원본과 픽셀을 비교하니 세 굵기 모두 달랐다. 글자 모양과 폭은 같았고, 원본의 구식 `kern` 테이블(굵기당 908~945쌍)을 `subset-font`(harfbuzz)가 버리고 있었다. `AV To 12,000`의 조판 폭이 6142 → 6401 단위로 늘었다.
- 랜딩 제목은 폭이 같아 Lighthouse와 랜딩 화면만 봐서는 드러나지 않는다. Pretendard는 `GPOS`로 간격을 보정해 영향이 없었다.
- `subset-font`에는 버리는 테이블 목록에서 `kern`을 빼는 옵션이 없다.

## 해결

`pnpm build:fonts`가 `src`의 문자열·JSX 텍스트에서 글자를 모아 굵기마다 두 파일을 만든다.

- `core`: 문구 글자 + 영문·기호·한글 낱자 (Pretendard 약 56KB, 900은 숫자·`%`·공백만 약 5KB / A2Z 약 28KB)
- `rest`: 기존 서브셋의 나머지 글자 (Pretendard 약 210KB / A2Z 약 81KB). 해당 글자가 화면에 나올 때만 내려받는다

CSS에서 `rest`를 먼저, `core`를 나중에 선언한다. 범위가 겹치면 나중 선언이 먼저 쓰이므로 `rest`의 `unicode-range`에 한글 블록 전체를 적어 CSS를 줄였다.

A2Z는 서브셋을 TTF로 받은 뒤, 원본의 `kern` 쌍을 새 글리프 번호로 바꿔 다시 써넣고 woff2로 변환한다(`legacyKern.mjs`, `fontverter` 사용). 간격 보정은 한 파일 안의 두 글자에만 걸리므로, `core`와 `rest`에 남은 쌍의 합이 원본과 다르면 빌드가 실패하게 했다. 현재는 모든 쌍이 `core`에 있다.

## 개선 결과

측정 조건: 변경 전·후를 각각 `pnpm build`하고 빌드를 따로 복사해 `next start`(전 3000, 후 3001 포트)로 띄운 뒤 Lighthouse 모바일 기본값으로 번갈아 7회씩 쟀다. 전후 모두 `local('Pretendard …')` 항목을 지워 미설치 기기를 재현했다. 두 단계는 순서대로 적용했다(Pretendard 후 → A2Z).

| Pretendard (중앙값, 범위) | 개선 전            | 개선 후            | 측정 도구       |
| ------------------------- | ------------------ | ------------------ | --------------- |
| 전송량                    | 967KB              | 557KB              | Lighthouse 12.8 |
| 폰트 전송량               | 621KB              | 209KB              | Lighthouse 12.8 |
| FCP                       | 4358ms (4358~4365) | 2260ms (2259~2265) | Lighthouse 12.8 |
| LCP                       | 6608ms (6461~6615) | 4595ms (4508~4799) | Lighthouse 12.8 |
| Performance               | 0.55 (0.48~0.55)   | 0.70 (0.65~0.74)   | Lighthouse 12.8 |
| TBT                       | 464ms (449~735)    | 442ms (347~596)    | Lighthouse 12.8 |

| A2Z (중앙값, 범위) | 개선 전            | 개선 후            | 측정 도구     |
| ------------------ | ------------------ | ------------------ | ------------- |
| 전송량             | 557KB              | 489KB              | Lighthouse 12 |
| 폰트 전송량        | 209KB              | 141KB              | Lighthouse 12 |
| FCP                | 2258ms (2257~2261) | 1808ms (1807~1810) | Lighthouse 12 |
| LCP                | 4674ms (4509~4741) | 4518ms (4358~4556) | Lighthouse 12 |
| Speed Index        | 2259ms (2257~2678) | 1945ms (1913~2031) | Lighthouse 12 |
| Performance        | 0.72 (0.71~0.73)   | 0.75 (0.73~0.76)   | Lighthouse 12 |
| TBT                | 368ms (357~398)    | 356ms (329~417)    | Lighthouse 12 |

- TBT는 두 단계 모두 전후 범위가 겹쳐 차이가 있다고 보기 어렵다. A2Z 단계의 LCP도 범위가 겹친다(`kern` 복원 전에 한 번 더 잰 7회에서는 4660 → 4372ms).
- 브라우저 확인(Chromium): 문구 글자만 있으면 `core`만, 문구에 없는 한글이 나오면 `rest`도 받는다. 렌더링과 `html-to-image` 저장 결과가 원본 서브셋과 픽셀까지 같았다.

## 남은 한계

- 사용자 데이터에 문구 밖의 글자가 있는 화면은 굵기마다 두 파일을 받아 개선 전과 비슷하거나(Pretendard 약 266KB) 조금 더 많다(A2Z 약 109KB, 개선 전보다 약 11KB).
- 화면 문구가 많이 바뀌면 `pnpm build:fonts`를 다시 실행해야 효과가 유지된다. 하지 않아도 글자는 깨지지 않는다.
- Safari·iOS 실기기의 렌더링과 이미지 저장은 `미측정`.
- Pretendard는 OFL 예약 글꼴명이 있어, 직접 서브셋한 파일에 같은 이름을 쓰는 것이 조건에 맞는지 검토가 필요하다. A2Z 원본의 라이선스 파일이 저장소에 없어 서브셋·수정 배포 조건 확인이 필요하다.
