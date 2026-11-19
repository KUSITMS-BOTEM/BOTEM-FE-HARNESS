# Hooks

Claude Code가 특정 시점(프롬프트 제출·도구 실행 전후·턴 종료·세션 시작/종료)에 자동 실행하는 Node 스크립트 모음. 등록은 [settings.json](../settings.json)의 `hooks`, 스크립트는 이 폴더다. 이 README는 **어떤 훅이 언제 무엇을 하는지** 보는 색인이다.

새 훅을 추가하거나 동작을 바꾸면 아래 표를 같이 고친다.

## 한눈에 보기

| 시점(이벤트)       | 대상                                       | 훅                                                   | 하는 일                                                                    | 결과                                                  |
| ------------------ | ------------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------- |
| `UserPromptSubmit` | 모든 프롬프트                              | [log-prompt.mjs](log-prompt.mjs)                     | 사용자 프롬프트를 세션 로그(jsonl)에 기록                                  | 기록만                                                |
| `PreToolUse`       | `Bash`·`PowerShell`                        | [check-cli-security.mjs](check-cli-security.mjs)     | 위험 명령 패턴(파괴적 삭제·force push·`--no-verify`·시크릿 출력 등) 감지   | 해당 시 **차단**                                      |
| `PreToolUse`       | `Bash`·`PowerShell`·`Skill`                | [pre-pr-gate.mjs](pre-pr-gate.mjs)                   | `gh pr create` 또는 `/pr` 시 이번 세션에 `/quality-review`가 있었는지 확인 | 없으면 **차단**                                       |
| `PostToolUse`      | `Write`·`Edit`·`Bash`·`PowerShell`·`Skill` | [log-tool.mjs](log-tool.mjs)                         | 수정한 파일·실행한 명령·실행한 스킬을 세션 로그에 기록                     | 기록만 (게이트의 판정 근거)                           |
| `Stop`             | 턴 종료                                    | [stop-review-gate.mjs](stop-review-gate.mjs)         | 이번 세션 변경 파일을 보고 `/test`·`/security-review` 실행을 지시          | 조건 충족 시 종료를 막고 지시 전달(세션당 종류별 1회) |
| `SessionStart`     | 세션 시작                                  | [cleanup-session-logs.mjs](cleanup-session-logs.mjs) | 미업로드 세션 로그 재업로드 + 오래된 jsonl 정리                            | 알림은 stderr만                                       |
| `SessionEnd`       | 세션 종료(`/clear` 포함)                   | [session-end.mjs](session-end.mjs)                   | 종료 마커를 남기고 업로드를 분리 프로세스에 위임                           | 세션 종료를 막지 않음                                 |

종료 코드 규칙: `exit 2` + stderr = **차단/지시를 Claude에게 전달**, `exit 0` = 통과. 훅 오류는 통과로 처리해 작업을 막지 않는다.

## 훅별 상세

### 차단·지시 (워크플로 강제)

- **check-cli-security** — 모든 셸 명령이 권한 프롬프트 없이 실행되도록(`Bash(*)`) 설정돼 있어 **이 훅이 유일한 방어선**이다. 차단 규칙의 단일 소스는 파일 안 `rules` 배열이며, 차단 메시지에 사유가 그대로 노출되므로 설명을 구체적으로 쓴다.
  - 차단 예: 프로젝트 밖/루트 대상 `rm -rf`, `Remove-Item -Recurse -Force`(`node_modules`·`.git` 제외), `git clean -f`·`git reset --hard`·`git checkout -- .`, force push, `rebase -i`·`filter-branch`, `--no-verify`·`--amend`·`--no-gpg-sign`, `.env` 출력·외부 전송(`.env.example` 제외), 시스템 프로세스 종료(node/next 제외), 전역 패키지 설치, macOS Keychain 덤프·SIP 해제, Windows 디스크 초기화 등.
  - 정규식으로 못 막는 것(변수로 시크릿 출력, 파일 외부 업로드, `.env`가 섞인 커밋)은 사람·에이전트 판단에 의존한다.
  - 우회하지 말고 차단 사유에 맞는 안전한 방법으로 바꾼다. 규칙 추가는 `rules` 배열에만.
- **pre-pr-gate** — `/quality-review` 없이 PR 작성을 시도하면 차단한다. 한계: GitHub 웹 UI로 만든 PR은 관측할 수 없다.
- **stop-review-gate** — 턴이 끝날 때 이번 세션에 수정한 파일을 검사한다.
  - `src/components|widgets|hooks|utils|apis|store`·`src/app/api` 아래 `.ts(x)`에 대응 테스트(`X.test.ts(x)` 또는 `__tests__/X.test.ts(x)`)가 없으면 → `/test` 지시. 테스트·스토리·`.d.ts` 파일 자체는 대상이 아니다.
  - 경로에 `src/apis/`·`auth`·`.env`가 들어간 파일을 바꿨고 `/security-review`를 안 돌렸으면 → `/security-review` 지시.
  - 무한 루프 방지: 조건이 해소되면 사라지고, 발동하면 gate 마커를 남겨 **세션당 종류별 1회만** 발동한다. 대상 패턴(`SECURITY_PATTERN`·`TEST_TARGET_PATTERN`)은 파일 상단 「프로젝트 설정」에서 바꾼다.
  - 범위는 [CLAUDE.md](../../CLAUDE.md) 「자동 리뷰 게이트」와 같게 유지한다.

### 세션 로그 (기록·업로드)

세션 로그는 프로젝트 루트 `.dev/session-logs/`(git 미추적)에 jsonl로 쌓이고, 종료 시 md로 렌더해 BOTEM-PLAN `FE/session-log/`에 업로드된다.

- **log-prompt / log-tool** — 프롬프트·파일 수정·명령·스킬 실행을 기록한다. 위 게이트들은 같은 파일을 읽어 판정하므로 기록이 끊기면 게이트가 조용히 통과한다.
- **session-end** — 업로드를 기다리지 않고 detached 자식에게 넘긴 뒤 즉시 종료한다(SessionEnd는 timeout이 짧다). `.session-export.json`이 없으면 아무것도 하지 않는다.
- **cleanup-session-logs** — 시작 시 실패했던 업로드를 재시도하고, 업로드 완료 후 14일 / 미업로드라도 30일이 지난 jsonl을 삭제한다. **stdout 출력 금지**(SessionStart의 stdout은 Claude 컨텍스트에 주입된다).
- 끄기: 환경변수 `BOTEM_SESSION_EXPORT=0`. 실패한 세션 수동 재업로드는 [/sessionlog](../skills/sessionlog/SKILL.md).

## 공용 모듈

| 파일                                             | 역할                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| [session-state.mjs](session-state.mjs)           | 세션 로그에서 수정 파일·실행 스킬·발동한 게이트를 읽고 게이트 마커를 남기는 헬퍼 (stop·pre-pr 게이트 공용)         |
| [lib/log-path.mjs](lib/log-path.mjs)             | 로그 경로 규칙의 **단일 소스**. 쓰기·읽기 훅 모두 여기서만 경로를 만든다 — 따로 조립하면 게이트가 빈 로그를 읽는다 |
| [lib/session-export.mjs](lib/session-export.mjs) | jsonl → md 렌더 → BOTEM-PLAN 업로드. 멱등(여러 번 올려도 같은 결과)이며 원본 jsonl은 이동·삭제하지 않는다          |
| [lib/mask.mjs](lib/mask.mjs)                     | 업로드 직전 민감정보(토큰·키·JWT·`KEY=값` 등) 마스킹. 새 패턴은 `MASK_RULES`에만 추가                              |

## 수정할 때 주의

- 훅 변경 후에는 실제 시나리오로 확인한다(차단 훅은 해당 명령을 시도, 게이트는 대상 파일을 수정). 정상 경로를 막는 오탐이 가장 큰 위험이다.
- 훅은 세션 중 **우회하지 않는다**. 차단 메시지를 받으면 안내된 스킬·방법을 따른다([CLAUDE.md](../../CLAUDE.md) 「자동 리뷰 게이트」, 「영구 금지」).
- 새 훅을 추가하면 `settings.json` 등록과 이 README 표를 함께 갱신한다.
