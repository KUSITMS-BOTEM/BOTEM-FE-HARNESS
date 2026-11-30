# CI Lighthouse의 CPU 감속 배율을 로컬 측정에 맞춰 1.1로 낮춘다

> 작성일: 2026-12-01

## 맥락

- Lighthouse는 CPU를 기준 속도로 맞추지 않고, 측정하는 기계의 실제 CPU 속도에 감속 배율(기본 4배)을 곱한다. 그래서 기계가 다르면 TBT와 성능 점수가 크게 달라진다.
- CPU 성능 지표(`benchmarkIndex`, 리포트의 `CPU/Memory Power`)는 로컬 맥이 4623, CI 러너(`ubuntu-latest`)가 1250이었다. 둘 다 4배로 재면 CI가 약 3.7배 느리게 측정된다.
- `/perf`로 로컬에서 잰 점수와 PR CI 점수가 맞지 않아, 어느 쪽을 믿어야 하는지 혼란이 생겼다.

## 결정

CI 설정(`lighthouserc.json`, `lighthouserc.mock.json`)에 `throttling.cpuSlowdownMultiplier: 1.1`을 넣는다. 값은 `4 × 1250 ÷ 4623 ≈ 1.08`을 반올림했다. 로컬 `/perf` 설정은 기본값 4배를 그대로 둔다.

## 근거

- 로컬과 CI 점수를 근사치로 맞대 볼 수 있게 되고, CI 점수만 보고도 로컬 `/perf` 결과를 검증할 수 있다.
- 감수한 점: Lighthouse의 4배 배율은 일반 PC로 저사양 모바일을 흉내 내도록 정한 값이다. 1.1배는 CPU 감속이 거의 없는 상태라, **CI 점수는 표준 모바일 조건보다 높게 나온다.** 평가나 발표 자료에 점수를 쓸 때는 이 측정 조건을 함께 적는다.
- 감수한 점: GitHub 러너는 실행마다 배정되는 기계가 달라 `benchmarkIndex`가 흔들린다. 고정 배율로는 근사치로만 맞출 수 있다.

## 버린 대안

- **로컬을 CI에 맞춤(로컬 배율을 약 15배로 올림)**: 점수가 Lighthouse 표준에 가깝게 유지되지만, 로컬에서 보던 수치와 맞추는 쪽을 택했다.
- **그대로 둠(같은 환경 안에서 전후만 비교)**: 로컬과 CI 수치가 어긋나는 혼란이 계속된다.

## 영향

- 로컬 맥이나 CI 러너 사양이 바뀌면 리포트의 `CPU/Memory Power`를 다시 보고 배율을 계산한다: `4 × CI 지표 ÷ 로컬 지표`.
- 이 변경 이전 CI 리포트의 점수와 이후 점수는 측정 조건이 다르므로 비교하지 않는다.
- 관련: [lighthouserc.json](../../lighthouserc.json), [lighthouserc.mock.json](../../lighthouserc.mock.json), [perf/SKILL.md](../../.claude/skills/perf/SKILL.md), [lighthouse_msw_production_build.md](lighthouse_msw_production_build.md)
