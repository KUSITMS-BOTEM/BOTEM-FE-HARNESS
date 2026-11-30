# A2Z를 2단 서브셋으로 나누며 사라진 글자 간격 보정 복원

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #257, 브랜치 `refactor/257-onboarding-performance`, `src/assets/fonts/build-subset.mjs`, `src/assets/fonts/legacyKern.mjs`

## 문제 상황

랜딩(`/`)의 LCP 요소는 A2Z SemiBold 제목인데, 한글 2,350자를 담은 약 98KB 파일을 통째로 내려받았다.

## 과정

- [Pretendard와 같은 방식](pretendard_two_tier_subset.md)으로 화면 문구 글자(`core`)와 나머지(`rest`)로 나눴다. A2Z는 npm 패키지가 없어 저장소의 기존 서브셋을 원본(`A2Z/source/`)으로 둔다.
- Chromium에서 원본과 픽셀을 비교하니 세 굵기 모두 달랐다. 글자 모양과 폭은 같았고, 원본의 구식 `kern` 테이블(굵기당 908~945쌍)을 `subset-font`(harfbuzz)가 버리고 있었다. `AV To 12,000`의 조판 폭이 6142 → 6401 단위로 늘었다.
- 랜딩 제목은 폭이 같아 Lighthouse와 랜딩 화면만 봐서는 드러나지 않는다.
- Pretendard는 `GPOS`로 간격을 보정해 영향이 없었다.
- `subset-font`에는 버리는 테이블 목록에서 `kern`을 빼는 옵션이 없다.

## 해결

- 서브셋을 TTF로 받은 뒤, 원본의 `kern` 쌍을 새 글리프 번호로 바꿔 다시 써넣고 woff2로 변환한다(`legacyKern.mjs`, `fontverter` 사용).
- 간격 보정은 한 파일 안의 두 글자에만 걸린다. `core`와 `rest`에 남은 쌍의 합이 원본과 다르면 빌드가 실패하게 했다. 현재는 모든 쌍이 `core`에 있다.
- `core`는 약 28KB, `rest`는 약 81KB다.

## 개선 결과

| 지표 (7회 중앙값, 범위) | 개선 전            | 개선 후            | 측정 도구     |
| ----------------------- | ------------------ | ------------------ | ------------- |
| 전송량                  | 557KB              | 489KB              | Lighthouse 12 |
| 폰트 전송량             | 209KB              | 141KB              | Lighthouse 12 |
| FCP                     | 2258ms (2257~2261) | 1808ms (1807~1810) | Lighthouse 12 |
| LCP                     | 4674ms (4509~4741) | 4518ms (4358~4556) | Lighthouse 12 |
| Speed Index             | 2259ms (2257~2678) | 1945ms (1913~2031) | Lighthouse 12 |
| Performance             | 0.72 (0.71~0.73)   | 0.75 (0.73~0.76)   | Lighthouse 12 |
| TBT                     | 368ms (357~398)    | 356ms (329~417)    | Lighthouse 12 |
| CSS 전송량              | 23KB               | 24KB               | Lighthouse 12 |

측정 조건: 별도 git worktree에서 변경 전(`4eb3ef5`)과 후를 각각 `pnpm build`하고, 빌드를 따로 복사해 `next start`(전 3000, 후 3001 포트)로 띄운 뒤 Lighthouse 모바일 기본값으로 번갈아 7회씩 쟀다. 전후 모두 `local('Pretendard …')` 항목을 지워 미설치 기기를 재현했다.

- FCP·Speed Index·전송량은 전후 범위가 겹치지 않는다. LCP와 TBT는 범위가 겹친다. LCP는 `kern` 복원 전에 한 번 더 잰 7회에서는 4660 → 4372ms였다.

브라우저 확인(Chromium, 500·600·700): 문구 글자만 있으면 `core`만, 문구 밖 한글이 나오면 `rest`도 받는다. 화면 렌더링과 `html-to-image` 저장 결과가 원본 서브셋과 픽셀까지 같았다.

## 남은 한계

- 사용자 데이터에 문구 밖의 글자가 있는 화면은 굵기마다 두 파일(약 109KB)을 받아 개선 전보다 약 11KB 많다.
- Safari·iOS 실기기의 렌더링과 이미지 저장은 `미측정`.
- A2Z 원본의 라이선스 파일이 저장소에 없어, 서브셋·수정 배포 조건 확인이 필요하다.
