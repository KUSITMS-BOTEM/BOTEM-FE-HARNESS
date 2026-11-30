---
description: 화면 하나의 성능을 로컬 Lighthouse로 측정하고, 병목 증상에 맞는 기법을 techniques.md에서 골라 적용한 뒤 같은 조건으로 재측정해 troubleShootings에 기록한다. 기법 적용은 사용자 승인 후에만 한다.
---

측정 → 진단 → 기법 선택 → 적용 → 재측정 → 기록 순서를 지킨다. 측정으로 확인한 증상이 없으면 기법을 적용하지 않는다(`.claude/rules/performance.md`).

## 입력 형식

```
/perf <경로 또는 화면 이름> [증상 힌트(선택)]
```

예: `/perf /home`, `/perf 친구 프로필 LCP가 느림`

## 0단계 — 측정 조건 정하기

| 대상                                                | 빌드                                                                                                                            | 쿠키                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 로그인 뒤 페이지 (`lighthouserc.mock.json`의 URL들) | MSW production 빌드: `NEXT_PUBLIC_MSW_ENABLED=1 NEXT_PUBLIC_MSW_LIGHTHOUSE=1 pnpm build`                                        | `scripts/lhci.local.json`이 `Cookie: isLoggedIn=true`를 보낸다 |
| 로그인 전 페이지 (`/` 등)                           | 실제 빌드: `pnpm build`                                                                                                         | 쿠키 없이 측정한다 (`--config` 없이 아래 옵션을 직접 준다)     |
| 화면 전환·클릭 뒤 대기                              | Lighthouse로 안 잡힌다. 클릭 기준 시간 측정 (방법: `docs/troubleShootings/payout_account_transition_prefetch.md` 「측정 조건」) | -                                                              |

- 측정 수치는 **같은 기계·같은 조건의 전후 비교**에만 쓴다. MSW 빌드는 목 지연과 MSW 라이브러리 때문에 절대값이 실제보다 나쁘다(`docs/decisions/lighthouse_msw_production_build.md`). CI 리포트 값과 로컬 값은 근사치로만 맞대 본다.
- CI는 CPU 감속 배율을 1.1로 낮춰 로컬(4배)과 비슷하게 맞춰 두었다(`docs/decisions/lighthouse_ci_cpu_throttling_local_match.md`). 러너마다 CPU가 달라 몇 점 차이는 정상이고, CI 점수는 표준 모바일 조건보다 높게 나온다.

## 1단계 — 기준 측정

1. 현재 커밋(`git rev-parse --short HEAD`)과 커밋 안 된 변경 유무를 기록한다. 이것이 「개선 전」의 정의다.
2. 기존 결과가 섞이지 않게 옮긴다: `.lighthouseci`가 있으면 스크래치패드로 `mv`한다(끝나면 되돌린다).
3. 0단계의 빌드를 `run_in_background: true`로 실행한다. **빌드가 끝날 때까지 소스 파일을 고치지 않는다**(기준값이 섞인다).
4. 3회 측정한다. 3000번은 사용자의 dev 서버가 쓸 수 있어 3200번으로 띄운다.
   ```bash
   # 로그인 뒤 페이지
   pnpm exec lhci collect --config=.claude/skills/perf/scripts/lhci.local.json --url=http://localhost:3200/<경로>
   # 로그인 전 페이지
   pnpm exec lhci collect --url=http://localhost:3200/<경로> --numberOfRuns=3 \
     --startServerCommand="pnpm start -p 3200" --startServerReadyPattern=Ready
   ```
5. 결과 폴더를 스크래치패드로 옮기고 요약한다.
   ```bash
   mv .lighthouseci <스크래치패드>/lh_before
   node .claude/skills/perf/scripts/summarize.mjs <스크래치패드>/lh_before
   ```

## 2단계 — 진단과 기법 선택

1. 요약의 「LCP 구간」 「LCP 사진 체크」 「점수 0.9 미만 감사」 「실행 시간 상위 스크립트」를 보고 병목을 1~2개로 좁힌다.
2. [techniques.md](techniques.md)의 「증상」 열과 맞춰 기법을 고른다. 같은 기법의 「사례」 파일이 있으면 먼저 읽어 함정을 확인한다.
3. 맞는 행이 없으면 「후보」 표나 새 기법을 제안하되, 근거(감사 ID·수치)를 함께 적는다.
4. 사용자에게 병목, 고른 기법, 예상 효과, 트레이드오프를 보여주고 `AskUserQuestion`으로 승인받는다.

## 3단계 — 적용

- 한 번에 기법 하나만 적용한다. 여러 개를 함께 넣으면 어떤 기법이 효과를 냈는지 알 수 없다.
- 적용 뒤 `pnpm exec tsc --noEmit -p .`, 바꾼 파일 `eslint`·`prettier`, 관련 단위 테스트를 실행한다.

## 4단계 — 재측정

- 1단계와 **같은 빌드·같은 URL·같은 횟수**로 다시 재고 `lh_after`(기법이 여럿이면 `lh_step2` …)로 저장해 중앙값을 비교한다.
- 개선이 측정 오차 수준이면 그대로 보고한다. 되돌릴지는 사용자에게 묻는다. 효과가 없는 이유(예: 앞 단계 의존 관계가 그대로)를 LCP 구간으로 설명한다.

## 5단계 — 기능 확인

- 시트·다이얼로그 지연 로딩처럼 사용자 흐름이 바뀌면 관련 E2E 스펙을 돌린다.
- Next 16은 같은 폴더에서 dev 서버를 두 개 띄우지 못한다. 사용자의 dev 서버(3000, MSW)가 떠 있으면 `webServer`를 끈 임시 설정으로 그 서버에 대고 돌린다. `.dev/`는 `.harness/.dev/`로 가는 심볼릭 링크라 import는 **절대 경로**로 쓴다.
  ```ts
  // .dev/scratchpad/pw.local.config.ts (작업 후 삭제)
  import base from "<레포 절대 경로>/playwright.config";
  export default {
    ...base,
    testDir: "<레포 절대 경로>/e2e",
    webServer: undefined,
    use: { ...base.use, baseURL: "http://localhost:3000" },
  };
  ```

## 6단계 — 정리와 기록

1. 옮겨 둔 `.lighthouseci`를 되돌리고 임시 파일을 지운다. `.next/`가 측정용 빌드로 덮였다고 사용자에게 알린다.
2. `docs/troubleShootings/`에 README 양식(문제 → 과정 → 해결 → 개선 결과 → 남은 한계)으로 한 건을 쓰고, README 「기록」 표에 한 줄 추가한다. 측정하지 않은 값은 `미측정`으로 적는다.
3. [techniques.md](techniques.md)를 갱신한다: 새 기법이면 행 추가, 기존 기법이면 「사례」에 파일명과 수치를 덧붙인다. 효과가 없었던 기법도 남긴다.

## 금지

- 측정 없이 기법 적용, 수치 지어내기
- 사용자 승인 없이 기법 적용
- 빌드·측정 중 소스 파일 수정
- 서로 다른 빌드 종류(MSW / 실제)의 수치 비교
- 사용자의 dev 서버 종료 (`kill`)
