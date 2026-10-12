# Learnings

디버깅·조사 과정에서 밝혀진 원인과 결론의 기록. 각 파일이 원본이고, 이 README가 유일한 색인이다.

**디버깅 전에 아래 「증상」 표를 먼저 훑는다.** 걸리는 항목이 있으면 그 파일만 읽고, 없으면 새로 조사한다 — 표에 없다는 건 아직 아무도 겪지 않은 문제라는 뜻이다.

## 증상 — 다시 마주칠 수 있는 문제

| 증상                                                                               | 기록                                                                                                  |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 폴더 하나를 지우려다 그 안의 형제 파일까지 전부 사라짐                             | [github_folder_recursive_delete.md](github_folder_recursive_delete.md)                                |
| 파일을 되돌렸는데 HEAD가 아니라 예전에 스테이징한 내용으로 복원됨                  | [powershell_utf8_file_edit.md](powershell_utf8_file_edit.md) — 「git checkout 복원 범위」 항목만 해당 |
| `tsc --noEmit -p .`가 항상 exit 0로 통과처럼 보이지만 실제로는 검사가 하나도 안 됨 | [tsc_root_tsconfig_solution_file_noop.md](tsc_root_tsconfig_solution_file_noop.md)                    |

## 패턴 — 구현·설계 시 참고

| 주제                                                                         | 기록                                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 스킬에서 에이전트를 단계마다 호출해 토큰이 두 배 이상 드는 구조              | [skill_agent_call_optimization.md](skill_agent_call_optimization.md)     |
| `.svg?react` + SVGO로 currentColor 아이콘 파이프라인 구축 / 다색 아이콘 분리 | [svgr_currentcolor_icon_pipeline.md](svgr_currentcolor_icon_pipeline.md) |

## 보관 — 현 환경(macOS · React/Vite)에서 해당 없음

이력 보존용. 디버깅 중에는 읽지 않는다.

| 기록                                     | 무효 사유                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| powershell_utf8_file_edit.md             | BOM 부분은 PowerShell 전용. git 복원 항목만 위 「증상」 표에서 유효                                             |
| vitest_emfile_phosphor_icons.md          | 원문에서 이미 Windows 로컬 한정으로 판정 + phosphor-icons 스택 교체                                             |
| powershell_heredoc_git_commit.md         | POSIX 셸에서 PowerShell here-string을 쓸 일이 없어 재현 불가. 올바른 heredoc 패턴은 `/commit` 스킬 7단계에 있음 |
| powershell_hook_stdin_utf8_corruption.md | 훅이 전부 Node `.mjs`로 교체됨 (`readFileSync(0, "utf8")`로 이미 UTF-8 명시)                                    |
| places_proxy_ratelimit_pattern.md        | Next.js Route Handler 전용                                                                                      |
| modal_slot_catchall_route.md             | Next.js parallel routes(`@modal` 슬롯) 전용                                                                     |
| backnav_spinner_dev_hydration.md         | Next 16 개발 모드 전용 회귀                                                                                     |

## 새 기록 추가

`/learnings` 스킬이 처리한다. 수동으로 쓸 때도 규칙은 같다.

1. `docs/learnings/{snake_case_topic}.md` 생성. **파일명에 날짜를 넣지 않는다** — 날짜는 파일 상단 `> 작성일:` 줄에 적는다
2. **위 표 중 하나에 한 줄 추가** — 이 단계를 빠뜨리면 기록이 없는 것과 같다
3. 자동 주입되는 룰로 승격할 내용(코딩 스타일·테스트·보안·배포)이면 `.claude/rules/`의 해당 파일에도 1~2줄로 압축해 함께 추가

「증상」 표의 문장은 파일 제목이 아니라 **겪게 될 현상**으로 쓴다. 원인을 모르는 상태에서 매칭돼야 하기 때문이다.

같은 주제를 다시 겪으면 파일이 이미 있다는 뜻이므로, 새로 만들지 말고 **기존 파일을 갱신**한다.
