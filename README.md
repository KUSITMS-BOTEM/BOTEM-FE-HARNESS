# BOTEM-FE-HARNESS

**보탬**(퍼스널 크라우드 펀딩 서비스)에서 사용하는 프론트엔드 하네스. [BOTEM-FE](https://github.com/KUSITMS-BOTEM/BOTEM-FE)에 `.harness` 서브모듈로 붙어 사용한다.

> 선물하고 싶은 대상을 위해 여러 명이 함께 돈을 모아, 가격 부담 없이 그 사람이 정말 원하는 선물을 줄 수 있게 한다.

## 목차

1. [하네스가 하는 일](#하네스가-하는-일)
2. [폴더 구성](#폴더-구성)
3. [개발 워크플로우](#개발-워크플로우)
4. [스킬](#스킬)
5. [훅](#훅)
6. [규칙](#규칙)
7. [서브에이전트](#서브에이전트)
8. [문서 (docs)](#문서-docs)
9. [사용법](#사용법)
10. [하네스를 고칠 때](#하네스를-고칠-때)

---

## 하네스가 하는 일

| 영역         | 방식                                                         | 예시                                                       |
| ------------ | ------------------------------------------------------------ | ---------------------------------------------------------- |
| **지침**     | `CLAUDE.md`가 매 세션 로드된다                               | 기술 스택, 읽기 규칙, 영구 금지 사항                       |
| **규칙**     | 매칭되는 파일을 읽을 때 자동 주입된다                        | `.tsx`를 읽으면 접근성·모바일 규칙이 붙는다                |
| **스킬**     | `/스킬명`으로 호출하는 작업 절차                             | `/test`, `/quality-review`, `/pr`                          |
| **훅**       | 프롬프트·도구 실행·턴 종료 같은 시점에 자동 실행된다         | 위험 명령 차단, 리뷰 누락 시 PR 차단, 세션 로그 기록       |
| **에이전트** | 읽기 전용 리뷰어를 별도 컨텍스트에서 실행한다                | `a11y-reviewer`, `senior-reviewer`                         |
| **문서**     | 결정·학습·트러블슈팅을 코드와 같은 레포에서 관리한다         | `docs/decisions/`, `docs/learnings/`                       |

**원칙**은 [CLAUDE.md](CLAUDE.md) 상단의 Engineering Guidelines 4가지다.

1. **Think Before Coding** — 가정하지 않고, 불확실하면 질문한다. 비트리비얼 작업은 Plan Mode로 승인받은 뒤 구현한다.
2. **Simplicity First** — 요청한 것만 구현한다. 미사용 추상화·유연성을 만들지 않는다.
3. **Surgical Changes** — 건드린 코드만 수정하고 인접 코드·포맷은 그대로 둔다.
4. **Goal-Driven Execution** — 작업을 검증 가능한 목표로 바꾸고, 멀티스텝 작업은 단계별 계획과 검증 방법을 먼저 제시한다.

---

## 폴더 구성

```
BOTEM-FE-HARNESS/
├── CLAUDE.md                  프로젝트 지침 (기술 스택·읽기 규칙·자동 리뷰 게이트·영구 금지)
├── AGENTS.md                  CLAUDE.md를 참조하는 에이전트 공용 진입점
│
├── .claude/
│   ├── settings.json          권한 기본값(plan 모드)과 훅 등록
│   ├── skills/                /스킬명으로 호출하는 작업 절차 (스킬당 폴더 + SKILL.md)
│   │   └── README.md          스킬 색인
│   ├── hooks/                 자동 실행 Node 스크립트 (.mjs)
│   │   ├── lib/               훅 공용 모듈 (로그 경로·마스킹·세션 업로드)
│   │   └── README.md          훅 색인
│   ├── rules/                 파일 경로 매칭으로 자동 주입되는 코드 규칙
│   │   └── README.md          규칙 색인
│   └── agents/                읽기 전용 리뷰 서브에이전트
│
├── docs/
│   ├── design.md              디자인 토큰·UI 기준
│   ├── folder_structure_guide.md  src/ 폴더 구조 가이드
│   ├── query_cache.md         쿼리 캐시(staleTime·gcTime) 등급 기준과 쿼리별 분류표
│   ├── evaluation_criteria.md 큐시즘 평가 기준 원문
│   ├── decisions/             되돌리기 어렵거나 다시 논쟁날 결정의 기록
│   ├── learnings/             증상별 원인·해결, 구현 패턴
│   ├── troubleShootings/      성능 최적화·트러블슈팅 회고 (문제 → 과정 → 해결 → 수치)
│   └── todos/                 후속 작업·미결 사항 정리
│
└── .dev/                      git 미추적 로컬 전용 (스크래치패드, 세션 로그)
```

BOTEM-FE 루트에는 `.claude`, `.dev`, `docs`, `CLAUDE.md`가 `.harness` 안의 같은 이름을 가리키는 **심볼릭 링크**로 걸려 있다. 그래서 Claude Code는 BOTEM-FE에서 평소처럼 `.claude/`를 읽으면서도, 실제 파일은 하네스 레포에서 관리된다.

각 폴더의 `README.md`가 그 폴더의 색인이다. **파일을 추가하거나 바꾸면 같은 폴더 README에 한 줄을 반드시 같이 적는다.**

---

## 개발 워크플로우

```mermaid
flowchart TD
    A([작업 시작]) --> B[Plan Mode로 계획 승인]
    B --> C{무엇을 만드나}
    C -->|Figma 디자인| C1["/figma-to-component<br/>/figma-to-page"]
    C -->|백엔드 API 연동| C2["/api-connect"]
    C -->|로딩 UI| C3["/skeleton"]
    C -->|성능 개선| C4["/perf"]
    C1 --> D[구현]
    C2 --> D
    C3 --> D
    C4 --> D

    D --> E["턴 종료<br/>(Stop 훅이 변경 파일 점검)"]
    E -->|"components·widgets·hooks·utils 변경 +<br/>대응 테스트 없음"| T["/test"]
    E -->|"apis·인증·.env 변경"| S["/security-review"]
    T --> F
    S --> F
    E -->|해당 없음| F["/quality-review"]

    F --> G["/commit<br/>(harness-sync 먼저 실행)"]
    G --> H["/pr<br/>(quality-review 없으면 훅이 차단)"]
    H --> I["/branchlog"]
    I --> J([PR 생성 · CodeRabbit 리뷰])
    J --> K["/coderabbit-review"]
```

### 자동으로 개입하는 지점

| 상황                                                                    | 훅의 동작                                                       | 대응                          |
| ----------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------- |
| `src/components/`·`widgets/`·`hooks/`·`utils/` 변경에 대응 테스트가 없음 | 턴 종료를 막고 `/test` 실행을 지시 (세션당 1회)                 | `/test`                       |
| `src/apis/`·인증·`.env` 변경                                            | 턴 종료를 막고 `/security-review` 실행을 지시 (세션당 1회)      | `/security-review`            |
| `/quality-review` 없이 `gh pr create` 또는 `/pr` 실행                   | **차단**                                                        | `/quality-review` 먼저 실행   |
| 파괴적 삭제·force push·`--no-verify`·시크릿 출력 등 위험 명령          | **차단**                                                        | 안전한 방법으로 다시 시도     |

차단·지시 메시지를 받으면 우회하지 않고 해당 스킬을 실행한다. `/e2e`는 게이트가 없고 **사용자가 요청할 때만** 실행한다.

### 자주 쓰는 조합

- **새 화면**: `/figma-to-page` → (필요 시) `/api-connect` → `/skeleton` → `/test` → `/quality-review` → `/commit` → `/pr` → `/branchlog`
- **새 컴포넌트**: `/figma-to-component`(매핑표 승인 → 구현 → `a11y-reviewer` 검토) → `/test`
- **성능 개선**: `/perf`(측정 → 기법 선택 → 재측정 → troubleShootings 기록)
- **세션 이어가기**: `/handoff`로 `HANDOFF.md` 작성 → 다음 세션에서 읽고 시작

---

## 스킬

`/스킬명`으로 호출한다. 각 폴더의 `SKILL.md`가 원본이고, 언제·무엇을 하는지는 [skills/README.md](.claude/skills/README.md)에 있다.

### 코드 작성

| 스킬                                                          | 하는 일                                                                                                                                |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [figma-to-component](.claude/skills/figma-to-component/SKILL.md) | Figma 디자인을 토큰·아이콘 파이프라인·배치 규칙에 맞는 React 컴포넌트로 구현. **매핑표를 사용자가 승인한 뒤에만** 구현하고, 결과 보고 전에 `a11y-reviewer`로 접근성을 검토한다 |
| [figma-to-page](.claude/skills/figma-to-page/SKILL.md)         | Figma 페이지 링크 하나를 섹션 조합과 모션까지 구현. 모션 유무는 Figma MCP로 판별하고 StatusBar 같은 디바이스 프레임 장식은 무시한다      |
| [api-connect](.claude/skills/api-connect/SKILL.md)             | 백엔드 스펙으로 `{domain}Service.ts`·`useQuery/useMutation` 훅·MSW mock·타입을 만들고 컴포넌트에 연결                                  |
| [skeleton](.claude/skills/skeleton/SKILL.md)                   | 컴포넌트의 shimmer 스켈레톤을 같은 폴더 `skeleton/`에 만들고 `isLoading` 분기를 추가                                                   |
| [perf](.claude/skills/perf/SKILL.md)                           | 로컬 Lighthouse 3회 측정 → 병목 진단 → 기법 선택(승인 후 적용) → 같은 조건 재측정 → troubleShootings 기록                              |
| [react-best-practices](.claude/skills/react-best-practices/SKILL.md) | Vercel의 React·Next.js 성능 규칙 모음(워터폴·번들·리렌더 등). 프로젝트의 `performance`·`tanstack_query` 규칙이 우선 |
| [composition-patterns](.claude/skills/composition-patterns/SKILL.md) | Vercel 컴포지션 패턴. boolean prop이 늘거나 컴포넌트 API를 설계할 때 compound component·명시적 variant 등을 적용 |
| [write-stories](.claude/skills/write-stories/SKILL.md) | Storybook 스토리 작성 규칙에 보탬 관례(`src/stories/`, autodocs, a11y 검사)를 적용 |

### 테스트 · 리뷰

| 스킬                                                          | 하는 일                                                                                                              |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [test](.claude/skills/test/SKILL.md)                           | 테스트 케이스를 먼저 제안하고 승인 후 Vitest 단위 테스트를 작성                                                      |
| [e2e](.claude/skills/e2e/SKILL.md)                             | Playwright E2E 작성 가이드. 작성 중 발견한 실제 앱 문제는 `/issue` 초안으로 모아 사용자가 고른 것만 생성             |
| [next-dev-loop](.claude/skills/next-dev-loop/SKILL.md) | 실행 중인 `next dev`에서 수정한 코드의 컴파일·런타임 에러·화면을 확인. MSW 목 모드 실행법 포함 |
| [quality-review](.claude/skills/quality-review/SKILL.md)       | `dev` 대비 변경분을 위험도별(높음/중간/낮음)로 보고. **PR 직전 필수**. 루트 레포나 하네스의 README.md가 틀려지면 수정안 제시·승인 시 반영. 수정은 사용자 확인 후 |
| [security-review](.claude/skills/security-review/SKILL.md)     | OWASP 기준 읽기 전용 보안 감사 리포트                                                                                |
| [coderabbit-review](.claude/skills/coderabbit-review/SKILL.md) | PR의 미해결 CodeRabbit 코멘트를 현재 코드로 검증하고 반영/보류를 정리                                                |
| [eval-score](.claude/skills/eval-score/SKILL.md)               | 큐시즘 평가 기준 19개 세부 항목을 레포 근거로 0~5점 채점해 영역별 점수·총점·등급·부족 항목 Top 5 출력 (읽기 전용)    |

### Git · 협업

| 스킬                                                    | 하는 일                                                                                             |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [issue](.claude/skills/issue/SKILL.md)                   | 작업 설명을 이슈 양식 초안(제목+본문)으로 출력. 생성은 사용자가 직접                                |
| [commit](.claude/skills/commit/SKILL.md)                 | 한국어 양식 커밋 메시지를 만들고 yes/no 확인 후 실행. 가장 먼저 `harness-sync`를 호출               |
| [pr](.claude/skills/pr/SKILL.md)                         | 브랜치 커밋으로 PR 양식 초안(제목+본문) 출력. 생성은 사용자가 직접                                  |
| [harness-sync](.claude/skills/harness-sync/SKILL.md)     | `.harness`에 커밋 안 된 변경이 있으면 하네스 레포에 먼저 커밋 + push                                |

### 기록 · 인계

| 스킬                                                | 하는 일                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------- |
| [learnings](.claude/skills/learnings/SKILL.md)       | 새로 알게 된 패턴·주의점을 `docs/learnings/`에 기록하고 README 색인 갱신        |
| [branchlog](.claude/skills/branchlog/SKILL.md)       | 브랜치별 작업 내용을 work-log 형식으로 정리해 기획 레포에 기록                  |
| [sessionlog](.claude/skills/sessionlog/SKILL.md)     | 자동 업로드가 실패한 세션 로그를 수동 재업로드 (Windows 폴백 포함)              |
| [handoff](.claude/skills/handoff/SKILL.md)           | 현재 세션 맥락을 `HANDOFF.md`로 정리 (다음 세션 인계용)                         |

---

## 훅

Claude Code가 특정 시점에 자동 실행하는 Node 스크립트다. 등록은 [settings.json](.claude/settings.json)의 `hooks`, 스크립트는 [.claude/hooks/](.claude/hooks/README.md)에 있다.

| 시점               | 대상                                       | 스크립트                 | 하는 일                                                           | 결과                  |
| ------------------ | ------------------------------------------ | ------------------------ | ----------------------------------------------------------------- | --------------------- |
| `UserPromptSubmit` | 모든 프롬프트                              | `log-prompt.mjs`         | 프롬프트를 세션 로그(jsonl)에 기록                                | 기록만                |
| `PreToolUse`       | `Bash`·`PowerShell`                        | `check-cli-security.mjs` | 위험 명령 패턴 감지                                               | 해당 시 **차단**      |
| `PreToolUse`       | `Bash`·`PowerShell`·`Skill`                | `pre-pr-gate.mjs`        | PR 생성 시 이번 세션에 `/quality-review`가 있었는지 확인          | 없으면 **차단**       |
| `PostToolUse`      | `Write`·`Edit`·`Bash`·`PowerShell`·`Skill` | `log-tool.mjs`           | 수정한 파일·실행한 명령·실행한 스킬을 세션 로그에 기록            | 기록만 (게이트 근거)  |
| `Stop`             | 턴 종료                                    | `stop-review-gate.mjs`   | 변경 파일을 보고 `/test`·`/security-review` 지시                  | 조건 충족 시 지시     |
| `SessionStart`     | 세션 시작                                  | `cleanup-session-logs.mjs` | 미업로드 세션 로그 재업로드, 오래된 jsonl 정리                  | 알림은 stderr만       |
| `SessionEnd`       | 세션 종료(`/clear` 포함)                   | `session-end.mjs`        | 종료 마커를 남기고 업로드를 분리 프로세스에 위임                  | 종료를 막지 않음      |

- **종료 코드 규칙**: `exit 2` + stderr = 차단/지시를 Claude에게 전달, `exit 0` = 통과. 훅 자체의 오류는 통과로 처리해 작업을 막지 않는다.
- **세션 로그**: 프롬프트·수정 파일·명령·스킬이 `.dev/`에 기록되고, 세션 종료 시 기획 레포로 자동 업로드된다 (민감값은 `lib/mask.mjs`로 마스킹). 끄려면 환경변수 `BOTEM_SESSION_EXPORT=0`.
- 훅이 판정에 쓰는 근거는 `log-tool.mjs`의 기록이다. 그래서 "리뷰했는지"를 기억이 아닌 실제 실행 이력으로 확인한다.

---

## 규칙

`paths`에 매칭되는 파일을 **읽을 때** 자동 주입된다. 새 파일을 처음 만들 때는 주입이 늦으므로 해당 규칙을 직접 읽고 시작한다. 색인: [rules/README.md](.claude/rules/README.md).

| 규칙                                              | 적용 대상                                  | 다루는 것                                                                                              |
| ------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| [code_style](.claude/rules/code_style.md)         | `src/**/*.ts(x)`                           | 타입·네이밍·주석·함수 길이, `app → widgets → hooks → apis` 계층과 폴더 배치, 컴포넌트 재사용         |
| [tanstack_query](.claude/rules/tanstack_query.md) | `hooks`·`apis`·`widgets`                   | 쿼리 키 설계, mutation 후 캐시 반영(`invalidateQueries`/`setQueryData`), 낙관적 갱신, 캐시 등급 선택 |
| [async_states](.claude/rules/async_states.md)     | `widgets`·`hooks`·`apis`                   | 로딩·에러·빈 상태·성공 4상태 처리, 전역/화면별 에러 처리                                              |
| [accessibility](.claude/rules/accessibility.md)   | `components`·`widgets`·`app` `.tsx`        | 시맨틱 마크업, `aria-label`·`alt`·label, 키보드·포커스, 자동 검사(jsx-a11y·Storybook axe·E2E axe)    |
| [mobile_first](.claude/rules/mobile_first.md)     | `components`·`widgets` `.tsx`              | 터치 제스처, hover 전용 UI 금지, `dvh`·safe-area, `max-w-app` 한 열 레이아웃                          |
| [motion](.claude/rules/motion.md)                 | `components`·`widgets`·`hooks`             | 디자인팀이 정해주지 않은 모션·인터랙션 기준 (디자인팀 값 1순위)                                       |
| [testing_guide](.claude/rules/testing_guide.md)   | 테스트·`e2e/`·vitest/playwright 설정       | Vitest·MSW·Playwright 작성 규칙, `__tests__/` co-location, 핵심 흐름 우선순위                          |
| [performance](.claude/rules/performance.md)       | `src/**/*.tsx`·`hooks`·`next.config.*`     | 지연 로딩, 리렌더 최적화 기준, 캐싱, 측정 → 개선 → 기록 절차                                           |
| [security](.claude/rules/security.md)             | `src/apis/**`·`.env*`                      | `.env` 취급, API 통신·인증 토큰 보안                                                                   |
| [deploy](.claude/rules/deploy.md)                 | `next.config.*`·`package.json`·CI 설정     | 배포 전 체크리스트, 빌드 주의                                                                          |

---

## 서브에이전트

별도 컨텍스트에서 실행되는 **읽기 전용** 리뷰어다. 파일을 수정하지 않고 발견 사항만 반환한다.

| 에이전트                                       | 역할                                                                                                   | 호출                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| [a11y-reviewer](.claude/agents/a11y-reviewer.md)   | 모바일 웹 접근성(WCAG 2.2 AA, WAI-ARIA APG) 검토 — 시맨틱·이름·레이블·키보드·포커스·상태 알림        | `figma-to-component`·`figma-to-page`가 결과 보고 전에 필수 호출   |
| [senior-reviewer](.claude/agents/senior-reviewer.md) | 시니어 프론트엔드 관점의 코드 리뷰. 문제의 이유와 구체적 수정 방향을 짧은 코멘트로 제시             | "리뷰해줘" 요청 시                                                |

---

## 문서 (docs)

코드와 같은 레포에서 의사결정과 학습 이력을 관리한다. 모든 폴더는 **README가 유일한 색인**이고, 파일을 추가하면 색인에 한 줄을 같이 추가한다.

| 폴더                                         | 언제 쓰나                                              | 기록 형식                                           |
| -------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| [decisions/](docs/decisions/README.md)       | 구조·라이브러리·패턴처럼 되돌리기 어렵거나 다시 논쟁날 결정을 내렸을 때 | 결정과 버린 대안. 논쟁 없는 선택은 기록하지 않는다  |
| [learnings/](docs/learnings/README.md)       | 디버깅 중 원인이 밝혀졌거나 재사용할 패턴을 알게 됐을 때 | 「증상」 표(디버깅 전에 먼저 훑는다) + 「패턴」 표   |
| [troubleShootings/](docs/troubleShootings/README.md) | 성능 최적화·트러블슈팅을 해결했을 때           | 문제 상황 → 과정 → 해결 → 개선 결과(전후 수치 + 측정 도구). 측정하지 않았다면 `미측정`으로 적고 방법을 남긴다 |
| `todos/`                                     | 후속 작업·미결 사항이 생겼을 때                        | 사안별 md                                           |

이 밖의 참고 문서: [design.md](docs/design.md)(디자인), [folder_structure_guide.md](docs/folder_structure_guide.md)(`src/` 구조), [query_cache.md](docs/query_cache.md)(캐시 등급), [evaluation_criteria.md](docs/evaluation_criteria.md)(평가 기준).

`CLAUDE.md`의 「상황별 확인」이 "어떤 작업에서 어떤 문서를 읽을지"를 정한다. 예를 들어 디버깅 중 이상 증상을 만나면 learnings의 「증상」 표를 먼저 훑고, 걸리는 항목의 파일만 읽는다.

---

## 사용법

### 연결하기

BOTEM-FE 루트에서 서브모듈로 추가하고, 하네스 폴더를 루트에 심볼릭 링크로 연결한다.

```bash
git submodule add -b main https://github.com/KUSITMS-BOTEM/BOTEM-FE-HARNESS.git .harness

ln -s .harness/.claude   .claude
ln -s .harness/.dev      .dev
ln -s .harness/docs      docs
ln -s .harness/CLAUDE.md CLAUDE.md
```

이미 하네스가 연결된 BOTEM-FE를 새로 클론했다면 서브모듈만 받으면 된다.

```bash
git clone --recurse-submodules https://github.com/KUSITMS-BOTEM/BOTEM-FE.git
# 이미 클론했다면
git submodule update --init
```

### 일상 사용

1. Claude Code를 BOTEM-FE 루트에서 실행한다. 기본 권한 모드는 `plan`이라 변경 전에 계획을 먼저 승인한다.
2. 작업 종류에 맞는 스킬을 `/스킬명`으로 호출한다 ([워크플로우](#개발-워크플로우) 참고).
3. 훅의 차단·지시 메시지가 나오면 우회하지 말고 안내된 스킬을 실행한다.
4. 새로 알게 된 것은 `/learnings`, 해결한 성능·트러블슈팅은 `docs/troubleShootings/`에 남긴다.

### 검증 명령 (BOTEM-FE)

| 목적        | 명령                        |
| ----------- | --------------------------- |
| 빌드        | `pnpm build`                |
| 단위 테스트 | `pnpm test` (Vitest)        |
| E2E         | `pnpm e2e` (Playwright)     |
| Lint        | `pnpm lint`                 |

장시간 명령은 `run_in_background`로 실행한다.

---

## 하네스를 고칠 때

1. `.harness/` 안에서 파일을 수정한다 (`.claude/skills`, `hooks`, `rules`, `docs` 등).
2. 스킬·룰·훅을 추가·변경했다면 같은 폴더 `README.md`에 **무슨 내용이고 어떤 상황에 어떤 동작을 하는지** 적는다.
3. `/harness-sync`(또는 `/commit`이 자동 호출)로 하네스 레포에 먼저 커밋·push한다.
4. BOTEM-FE에서는 서브모듈 포인터가 바뀐 것을 별도로 커밋한다.

> `harness-sync`는 하네스를 서브모듈로 쓰는 **모든 레포가 공유**하는 스킬이다. BOTEM-FE 전용 로직을 넣지 않는다.

### 영구 금지

- `git add -A` / `git add .` (민감 파일이 섞일 위험)
- `--no-verify`, `--amend`, `--no-gpg-sign`
- `.env.example`을 제외한 `.env.*` 직접 수정
- 민감한 값(API 키 등)에 `NEXT_PUBLIC_` 접두사 (클라이언트 번들에 노출됨)

### 참고

- 스킬에 적힌 POSIX 셸 명령(HEREDOC 등)은 Windows에서도 PowerShell이 아닌 Bash 도구로 실행한다.
- `.dev/` 하위는 전부 git 미추적이다. 작업 중 임시 메모는 `.dev/scratchpad/`에 두고 작업이 끝나면 지운다.
