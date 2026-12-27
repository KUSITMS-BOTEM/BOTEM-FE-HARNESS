# Lighthouse MSW 측정 job을 나눠 CI 대기 줄이기

- 분류: 최적화
- 날짜: 2026-12-27
- 관련: #363, `chore/363-split-lighthouse-mock-job`, `.github/workflows/lighthouse.yml`, `.github/scripts/calibrateLighthouseCpu.mjs`

## 문제 상황

PR의 Lighthouse job 중 "MSW 빌드 · 전후 비교용"이 7~8분으로 가장 오래 걸렸다. 다른 두 job은 약 2.5~3.5분이다.

## 과정

Actions 실행 3건의 단계별 시간을 봤다. job 435~480초 중 `Lighthouse 측정`이 316~338초(URL 8개 × 3회)이고, 설치·빌드·CPU 보정 등 나머지는 약 2분이다. 측정 횟수와 대상은 유지하고 URL만 나누기로 했다. 2분할은 비회원 job보다 여전히 길 것으로 계산돼 3분할했다.

설정 파일을 3개로 쪼개면 `assert`·`settings`가 중복되고 로컬 측정(`/perf`)이 쓰는 URL 목록도 흩어져, 스크립트에서 나눴다.

## 해결

- matrix의 MSW 회원 설정을 `shard: 1/3`·`2/3`·`3/3` job 3개로 나눴다.
- `calibrateLighthouseCpu.mjs`가 shard를 받으면 URL을 번갈아 골라 설정에 넣는다(3·3·2개). CPU 보정은 job마다 그 러너에서 한다.
- PR 코멘트 `header`에 shard를 붙여 서로 덮어쓰지 않게 했다. 아티팩트 업로드 단계는 없다.

## 개선 결과

| 지표 | 개선 전 | 개선 후 | 측정 도구 |
| ---- | ------- | ------- | --------- |
| MSW 회원 job 소요 시간 | 435 · 435 · 480s | **미측정** (계산상 샤드당 약 4분) | GitHub Actions |
| 페이지별 성능 점수 | 아래 표 | **미측정** | PR 코멘트 |

개선 전 점수(PR #362, 실행 52087954116, CPU 지표 3046.5 · 감속 2.65배, 3회 중 대표값):

| 화면 | 성능 | 접근성 |
| ---- | ---- | ------ |
| `/home` | 79 | 100 |
| `/friends` | 83 | 95 |
| `/wish/request` | 100 | 100 |
| `/wish/recommended` | 80 | 96 |
| `/my/profile` | 85 | 100 |
| `/funding/12` | 99 | 100 |
| `/share/12` | 98 | 100 |
| `/share/92` | 80 | 100 |

측정 방법: 이 브랜치의 PR에서 샤드 3개의 job 시간과 코멘트의 점수를 위 값과 비교한다.

## 남은 한계

- 페이지마다 러너가 달라질 수 있다. CPU 보정은 job별로 하지만 CPU와 무관한 차이는 남는다.
- job마다 설치·빌드가 반복돼 Actions 총 사용 시간은 늘어난다.
