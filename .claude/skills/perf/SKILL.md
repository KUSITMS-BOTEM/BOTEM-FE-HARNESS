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

먼저 증상, 사용자 영향(누가 어느 흐름에서 무엇을 기다리나), 기기·네트워크·캐시 조건을 한 줄씩 적는다. 그다음 증상에 맞는 지표를 하나 고른다. 지표마다 뜻이 다르다. 예를 들어 번들을 줄여도 LCP가 그대로일 수 있다.

| 증상                                 | 지표                          | 도구                              |
| ------------------------------------ | ----------------------------- | --------------------------------- |
| 첫 화면이 늦게 뜸                    | LCP·FCP, LCP 구간             | Lighthouse(아래 표)               |
| 첫 화면이 굳어 있음                  | TBT, `bootup-time`            | Lighthouse                        |
| 내용이 밀림                          | CLS, 밀린 요소                | Lighthouse                        |
| JS가 많음                            | 첫 화면 JS(KB), 라우트 청크   | `next analyze`, Lighthouse 전송량 |
| 요청이 많거나 차례로 기다림          | 요청 수, 요청 순서(waterfall) | Chrome DevTools MCP 네트워크 목록 |
| 클릭·탭 전환이 버벅임, 리렌더가 잦음 | commit 수, commit별 렌더 시간 | 「렌더 측정」                     |
| 누른 뒤 다음 화면까지 대기           | 클릭 기준 시간                | 아래 표 세 번째 행                |

| 대상                                                | 빌드                                                                                                                            | 쿠키                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 로그인 뒤 페이지 (`lighthouserc.mock.json`의 URL들) | MSW production 빌드: `NEXT_PUBLIC_MSW_ENABLED=1 NEXT_PUBLIC_MSW_LIGHTHOUSE=1 NEXT_PUBLIC_API_BASE_URL=https://api.botem.test pnpm build`                                        | `scripts/lhci.local.json`이 `Cookie: isLoggedIn=true`를 보낸다 |
| 비회원 공유 화면 (`lighthouserc.guest.json`의 URL들) | 위와 같은 MSW production 빌드 | 쿠키 없이 측정한다 (1단계의 「로그인 전 페이지」 명령) |
| 로그인 전 페이지 (`/` 등)                           | 실제 빌드: `pnpm build`                                                                                                         | 쿠키 없이 측정한다 (`--config` 없이 아래 옵션을 직접 준다)     |
| 화면 전환·클릭 뒤 대기                              | Lighthouse로 안 잡힌다. 클릭 기준 시간 측정 (방법: `docs/troubleShootings/payout_account_transition_prefetch.md` 「측정 조건」) | -                                                              |

- 측정 수치는 **같은 기계·같은 조건의 전후 비교**에만 쓴다. MSW 빌드는 목 지연과 MSW 라이브러리 때문에 절대값이 실제보다 나쁘다(`docs/decisions/lighthouse_msw_production_build.md`). CI 리포트 값과 로컬 값은 근사치로만 맞대 본다.
- CI는 측정 전에 러너의 CPU를 재서 로컬(4배)과 비슷한 조건이 되도록 감속 배율을 실행마다 계산한다(`docs/decisions/lighthouse_ci_cpu_calibration_per_run.md`). 쓴 배율은 PR 코멘트에 나온다. CPU와 무관한 흔들림은 남아 1~3점 차이는 오차로 본다.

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

아래 순서로 좁힌다. 해당 없는 단계는 건너뛰되 건너뛴 이유를 적는다.

1. **요청 순서**: 서로 의존하지 않는 요청을 차례로 `await`하는지, 값을 쓰지 않는 분기까지 앞에서 기다리는지 본다. Chrome DevTools MCP로 화면을 열어 네트워크 요청 목록의 시작·끝 시각을 보거나, 코드를 읽어 확인한다.
2. **Lighthouse 요약**: 「LCP 구간」 「LCP 사진 체크」 「점수 0.9 미만 감사」 「실행 시간 상위 스크립트」를 본다.
3. **렌더**: 상호작용 증상이면 「렌더 측정」으로 commit 수와 오래 걸린 컴포넌트를 본다. 다른 state로 계산할 수 있는 값을 effect로 복제하는지, 이벤트에서 할 일을 effect로 처리하는지도 확인한다.
4. **빌드 결과**: 라우트 청크, 서드파티 SDK, 이미지·폰트 자산을 본다.
5. **통제할 수 없는 요인 분리**: 외부 API, 외부 사진 서버(picsum·쇼핑몰), CDN, 브라우저 확장, 캐시 상태가 차지하는 몫을 따로 적는다. 이 몫은 코드로 개선했다고 주장하지 않는다.
6. 병목을 1~2개로 좁히고 **원인 확신도**(높음/중간/낮음과 근거)와 **최소 변경 가설**("X를 바꾸면 Y가 Z만큼 줄 것")을 적는다.
7. [techniques.md](techniques.md)의 「증상」 열과 맞춰 기법을 고른다. 같은 기법의 「사례」 파일이 있으면 먼저 읽어 함정을 확인한다. 맞는 행이 없으면 「후보」 표나 새 기법을 제안하되, 근거(감사 ID·수치)를 함께 적는다.
8. 사용자에게 병목, 확신도, 고른 기법, 예상 효과, 트레이드오프를 보여주고 `AskUserQuestion`으로 승인받는다.

## 렌더 측정

리렌더와 느린 상호작용은 개발 서버(`pnpm dev`)에서 React DevTools MCP로 잰다. 페이지 쪽 등록 코드는 `src/instrumentation-client.ts`에 이미 있다(개발 모드 전용, [결정 기록](../../../docs/decisions/react_devtools_mcp_instrumentation_client.md)). MCP 서버는 각자 한 번 등록하고 세션을 새로 시작한다.

```bash
claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@1.14.0 --categoryExperimentalThirdParty --no-usage-statistics --no-performance-crux
```

Chrome DevTools MCP 도구가 세션에 없으면 렌더는 「미측정」으로 보고한다. 측정 없이 리렌더가 원인이라고 단정하지 않는다.

1. 측정할 화면과 조작을 한 문장으로 정한다(예: 홈에서 위시 탭 → 펀딩 탭 전환).
2. MCP가 연 Chrome에서 화면을 연다. 이 Chrome은 전용 프로필을 쓴다. 로그인 뒤 화면은 MSW 개발 서버라면 `isLoggedIn=true` 쿠키를 넣고, 실서버라면 처음 한 번 로그인한다.
3. `list_3p_developer_tools`로 `react` 묶음이 보이는지 확인한다. 이후 도구는 `execute_3p_developer_tool`로 부른다.
4. 새로고침 → `react_start_profiling` → 정한 조작 한 번 → `react_stop_profiling`.
5. `react_get_trace_overview`로 commit 수와 commit별 렌더 시간·바뀐 컴포넌트 수를 본다. 가장 오래 걸린 commit은 `react_get_commit_report`로 열어 `actualDuration`·`selfDuration`을 본다.
6. 의심 컴포넌트는 `react_find_components`(원래 이름. React Compiler 때문에 `Forget(이름)`으로 보인다) → `react_get_component_by_uid`(`includeHooks: true`)로 props·hook 값이 commit마다 바뀌는지 본다.
7. 고친 뒤 같은 화면·같은 조작으로 4~5를 다시 하고 commit 수와 시간을 비교한다.

- 개발 빌드 값이라 운영보다 느리다. 같은 조건의 전후 비교에만 쓴다.
- uid는 새로고침하면 바뀐다. 트리에는 Next 개발 도구 화면의 컴포넌트(`Forget(b)` 같은 축약 이름)도 섞이니 이름으로 찾는다.
- 실험 단계 도구라 이름·출력이 버전마다 바뀔 수 있다. 도구가 안 보이면 `list_3p_developer_tools` 결과로 이름을 다시 확인한다.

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
2. `docs/troubleShootings/`에 README 양식(문제 → 과정 → 해결 → 개선 결과 → 남은 한계)으로 한 건을 쓰고, README 「기록」 표에 한 줄 추가한다. 측정하지 않은 값은 `미측정`으로 적는다. 「남은 한계」에는 측정 환경 주의점(MSW 빌드·개발 빌드·CPU 배율), UX 트레이드오프(예: 첫 열림 지연), 남은 외부 원인(2단계 5번)을 적는다.
3. [techniques.md](techniques.md)를 갱신한다: 새 기법이면 행 추가, 기존 기법이면 「사례」에 파일명과 수치를 덧붙인다. 효과가 없었던 기법도 남긴다.

## 금지

- 측정 없이 기법 적용, 수치 지어내기
- 사용자 승인 없이 기법 적용
- 빌드·측정 중 소스 파일 수정
- 서로 다른 빌드 종류(MSW / 실제)의 수치 비교
- 로딩·에러·빈 상태를 없애거나 숨겨서 빨라 보이게 만들기. 비동기 영역은 공간을 예약해 둔다(`.claude/rules/async_states.md`)
- 통제할 수 없는 외부 요인의 변화를 코드 개선 효과로 보고하기
- 사용자의 dev 서버 종료 (`kill`)
