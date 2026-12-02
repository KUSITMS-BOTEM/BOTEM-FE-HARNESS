# 내 프로필 로딩 표시가 목록으로 바뀌며 화면이 밀리던 문제

- 분류: 최적화
- 날짜: 2026-12-03
- 관련: 브랜치 `chore/308-lighthouse-ci-add-pages`, `src/widgets/user/MyProfileContainer.tsx`, `src/widgets/user/skeleton/MyProfileSkeleton.tsx`

## 문제 상황

`/my/profile`의 Lighthouse 성능 점수가 76점이었다(MSW 빌드). LCP 외에 CLS 0.168이 점수를 깎았다.

## 과정

1. `layout-shifts` 감사에서 밀린 요소는 프로필 목록을 감싼 `main > div` 하나였다.
2. 로딩·실패 분기와 성공 분기가 같은 자리의 `div`라, 가운데 있던 로딩 점 영역이 왼쪽 끝부터 시작하는 전체 너비 목록으로 바뀐다. React가 같은 DOM 노드를 재사용해 이동으로 잡힌 것으로 본다(코드로 추정, 노드 재사용만 따로 실험하지는 않음).
3. 이 로딩 표시는 `8cdd963`(2026-12-02)에서 추가됐다. 로딩·실패 안내는 필요하므로 없애지 않고, 자리를 예약하는 방법을 골랐다.
4. MSW 청크가 점수를 왜곡하는지 보려고, MSW를 끄고 로컬 API 대역 서버(응답 50ms)를 쓴 빌드로도 쟀다.

## 해결

- `MyProfileSkeleton.tsx`: 사진·행 3개·링크 상자 자리를 성공 화면과 같은 크기로 예약한다.
- `MyProfileContainer.tsx`: 로딩이면 스켈레톤, 실패면 안내와 "다시 시도"를 보여준다. 헤더와 "회원 탈퇴" 버튼은 로딩·실패 중에도 그대로 있다.

## 개선 결과

3회 중앙값. 측정 도구는 Lighthouse 13.6.0.

| 지표        | 빌드     | 개선 전 | 개선 후 |
| ----------- | -------- | ------- | ------- |
| Performance | MSW      | 76      | **83**  |
| CLS         | 〃       | 0.168   | **0**   |
| LCP         | 〃       | 4,641ms | 4,640ms |
| TBT         | 〃       | 34ms    | 48ms    |
| Speed Index | 〃       | 1,298ms | 1,978ms |
| Performance | MSW 없음 | 83      | **86**  |
| CLS         | 〃       | 0.108   | **0**   |
| LCP         | 〃       | 4,260ms | 4,255ms |
| TBT         | 〃       | 39ms    | 29ms    |
| Speed Index | 〃       | 908ms   | 904ms   |

본문 영역 크기(412px 폭, Playwright): 스켈레톤 372×311px, 성공 화면 372×311.4px.

측정 조건

- 로컬 macOS, `Cookie: isLoggedIn=true`, Lighthouse 기본 모바일 시뮬레이션(CPU 4배 감속). 개선 전은 `32111b6`이다.
- 레포와 분리한 복사본에서 포트 3210으로 빌드·측정했다. `.env`를 넣지 않아 Sentry DSN이 없다.
- 같은 기계에서 다른 작업이 함께 돌고 있었다. 조건별 3회 점수는 모두 같았다.
- 실기기·배포 환경은 **미측정**. 배포 뒤 Lighthouse나 Sentry Web Vitals의 CLS로 확인한다.

## 남은 한계

- LCP는 그대로다. MSW 빌드가 85점이 되려면 LCP가 약 4,470ms 이하여야 한다(점수 곡선 계산값, 약 170ms 부족).
- MSW 빌드의 Speed Index는 1,298 → 1,978ms로 늘었다. MSW 없는 빌드에서는 그대로였고, 원인은 확인하지 않았다.
- `/wish/recommended`(MSW 80, MSW 없음 79)는 이번에 바꾸지 않았다.
