# Skills

`/스킬명`으로 호출하는 작업 절차 모음. 각 폴더의 `SKILL.md`가 원본이고, 이 README는 **언제 · 무엇을 하는지** 훑어보는 색인이다. 세부 절차는 해당 `SKILL.md`를 읽는다.

새 스킬을 추가하면 아래 표에 한 줄을 반드시 추가한다.

## 코드 작성

| 스킬                                                  | 언제 쓰나                                      | 하는 일                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [figma-to-component](figma-to-component/SKILL.md)     | Figma 디자인/스크린샷을 컴포넌트로 만들 때     | 토큰·아이콘 파이프라인·배치 규칙에 맞는 React 컴포넌트 구현. **매핑표를 사용자가 승인한 뒤에만** 구현. 결과 보고 전에 `a11y-reviewer` 에이전트로 접근성 검토(필수)                                                                                                                                                                                          |
| [figma-to-page](figma-to-page/SKILL.md)               | Figma 페이지 링크 하나를 페이지로 만들 때      | 섹션 조합과 모션 구현. 모션 유무는 Figma MCP로 자동 판별, 디바이스 프레임 장식(StatusBar 등)은 무시. 승인 후 구현. 결과 보고 전에 `a11y-reviewer` 에이전트로 접근성 검토(필수)                                                                                                                                                                              |
| [api-connect](api-connect/SKILL.md)                   | 백엔드 API를 화면에 연결할 때                  | 백엔드 레포에서 스펙을 조회해 `{domain}Service.ts`·`useQuery/useMutation` 훅·MSW mock·타입을 만들고 컴포넌트에 연결. 로딩·에러·빈 상태는 [async_states.md](../rules/async_states.md) 기준                                                                                                                                                                   |
| [skeleton](skeleton/SKILL.md)                         | 로딩 중 UI가 필요할 때                         | 대상 컴포넌트의 shimmer 스켈레톤을 같은 폴더 `skeleton/`에 만들고 `isLoading` 분기를 추가 (MSW 지연 처리는 제외)                                                                                                                                                                                                                                            |
| [perf](perf/SKILL.md)                                 | 화면 하나의 성능을 개선할 때                   | 증상에 맞는 지표 선택 → 로컬 Lighthouse 3회 측정(`scripts/`) → 요청 순서·렌더(React DevTools MCP, 「렌더 측정」)·외부 요인까지 병목 진단 → [techniques.md](perf/techniques.md)에서 증상에 맞는 기법 선택(승인 후 적용) → 같은 조건 재측정 → troubleShootings 기록·기법 목록 갱신. CI는 러너 CPU를 재서 배율을 로컬과 근사하게 맞춰 CI 결과로 교차 확인 가능 |
| [react-best-practices](react-best-practices/SKILL.md) | React·Next.js 코드를 쓰거나 성능을 점검할 때   | Vercel 성능 규칙(워터폴·번들·리렌더 등). 프로젝트 `performance.md`·`tanstack_query.md`가 우선                                                                                                                                                                                                                                                               |
| [composition-patterns](composition-patterns/SKILL.md) | boolean prop이 늘거나 컴포넌트 API를 설계할 때 | Vercel 컴포지션 패턴 8개(compound component, 명시적 variant 등)                                                                                                                                                                                                                                                                                             |
| [write-stories](write-stories/SKILL.md)               | 스토리를 쓰거나 고칠 때                        | `npx storybook skills write-stories` 규칙을 읽고 보탬 관례(`src/stories/`, `title`, autodocs, a11y `error`)를 적용                                                                                                                                                                                                                                          |
| [next-dev-loop](next-dev-loop/SKILL.md)               | 수정한 코드가 실제로 동작하는지 확인할 때      | `next dev`를 `/_next/mcp`와 `npx playwright cli` 두 시점으로 검증. MSW 목 모드 실행법 포함                                                                                                                                                                                                                                                                  |

## 테스트 · 리뷰

| 스킬                                            | 언제 쓰나                                                        | 하는 일                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [test](test/SKILL.md)                           | `components`·`widgets`·`hooks`·`utils` 파일을 만들거나 고친 직후 | 테스트 케이스를 먼저 제안 → 승인 후 Vitest 단위 테스트 작성. 대응 테스트가 없으면 훅이 턴 종료 시 호출을 지시                                                                                                                                                                                                          |
| [e2e](e2e/SKILL.md)                             | 로그인·결제 같은 핵심 흐름의 E2E를 쓸 때                         | Playwright 스펙 작성 가이드(`page.route` 모킹, `--debug=cli` 디버깅 등). 작성 중 발견한 실제 앱 문제(목 데이터 문제 제외)는 작업 끝에 `/issue` 초안으로 모아 보여주고 사용자가 고른 것만 생성. 게이트 없음 — **사용자가 요청할 때만**                                                                                  |
| [quality-review](quality-review/SKILL.md)       | **PR 작성 직전(필수)**                                           | `dev` 대비 변경분을 `code-reviewer`에 위임해 위험도별(높음/중간/낮음) 보고. 집중 포인트 우선, 접근성·비동기 3상태·성능도 점검. 변경분 때문에 루트 레포의 README.md(기술 스택·디렉토리 구조·CI/CD·로컬 실행)나 `.harness/README.md`(폴더 구성·스킬·훅·규칙 등 하네스 구조)가 틀려지면 수정안을 제시하고 승인 시 반영. 수정은 사용자 확인 후. 없이 `/pr`·`gh pr create` 하면 훅이 차단 |
| [security-review](security-review/SKILL.md)     | `src/apis/`·인증·`.env` 수정 후                                  | OWASP 기준 읽기 전용 보안 감사 리포트 출력. 해당 변경 시 훅이 턴 종료 때 호출을 지시                                                                                                                                                                                                                                   |
| [coderabbit-review](coderabbit-review/SKILL.md) | PR에 CodeRabbit 리뷰가 달렸을 때                                 | 미해결 코멘트를 가져와 현재 코드로 검증한 뒤 반영/보류를 정리                                                                                                                                                                                                                                                          |
| [eval-score](eval-score/SKILL.md)               | 큐시즘 평가 기준 대비 현재 수준을 점검할 때                      | [evaluation_criteria.md](../../docs/evaluation_criteria.md)의 19개 세부 항목을 레포 근거(파일·CI·Lighthouse 결과)로 0~5점 채점해 영역별 점수·총점·등급(S~D)·부족 항목 Top 5를 출력. 읽기 전용                                                                                                                          |

## Git · 협업

| 스킬                                  | 언제 쓰나                                       | 하는 일                                                                                                                                |
| ------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [issue](issue/SKILL.md)               | 작업을 이슈로 만들 때                           | 이슈 양식 초안(제목+본문)만 출력. 생성은 사용자가 직접                                                                                 |
| [commit](commit/SKILL.md)             | 커밋할 때                                       | 한국어 양식 커밋 메시지를 만들고 yes/no 확인 후 실행. 가장 먼저 `harness-sync`를 호출                                                  |
| [pr](pr/SKILL.md)                     | PR을 올릴 때                                    | 브랜치 커밋으로 PR 양식 초안(제목+본문)만 출력. 생성은 사용자가 직접                                                                   |
| [harness-sync](harness-sync/SKILL.md) | `.harness` 서브모듈에 커밋 안 된 변경이 있을 때 | 하네스 레포에 먼저 커밋+push. `/commit`이 자동 호출하며 단독 호출도 가능. 하네스를 쓰는 모든 레포가 공유하므로 BOTEM-FE 전용 로직 금지 |

## 기록 · 인계

| 스킬                              | 언제 쓰나                                   | 하는 일                                                                         |
| --------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------- |
| [learnings](learnings/SKILL.md)   | 새 패턴·주의점·까다로운 오류를 알게 됐을 때 | `docs/learnings/`에 기록 + README 색인 갱신, 필요하면 rules에도 압축 추가       |
| [branchlog](branchlog/SKILL.md)   | PR 전후                                     | 브랜치 작업 내용을 work-log md로 정리해 BOTEM-PLAN `FE/branch-log/`에 기록·push |
| [sessionlog](sessionlog/SKILL.md) | 자동 업로드가 실패했을 때만                 | 세션 로그 md를 BOTEM-PLAN에 수동 재업로드(Windows 폴백 포함)                    |
| [handoff](handoff/SKILL.md)       | 다음 세션에 이어갈 때                       | 현재 세션 맥락을 `HANDOFF.md`로 정리하고 확인 후 저장                           |

## 훅이 자동으로 호출을 지시하는 스킬

차단·지시 메시지를 받으면 우회하지 말고 해당 스킬을 실행한다 (자세한 조건은 [CLAUDE.md](../../CLAUDE.md) 「자동 리뷰 게이트」).

| 조건                                                                | 스킬                         |
| ------------------------------------------------------------------- | ---------------------------- |
| `src/components/`·`widgets/`·`hooks/`·`utils/` 변경에 테스트가 없음 | `/test`                      |
| `src/apis/`·인증·`.env` 변경                                        | `/security-review`           |
| `/quality-review` 없이 `/pr`·`gh pr create`                         | **차단** → `/quality-review` |
