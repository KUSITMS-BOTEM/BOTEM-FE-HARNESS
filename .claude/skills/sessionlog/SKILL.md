---
description: 세션 로그 md를 BOTEM-PLAN에 수동 재업로드 (자동 업로드가 실패했거나 특정 세션을 다시 올릴 때만)
---

# /sessionlog

세션 로그는 **자동으로** 기록된다. 이 스킬은 자동 업로드가 실패한 세션을 손으로 다시 올릴 때만 쓴다.

## 자동 기록 동작 (참고)

- 훅이 `.dev/session-logs/{branch_key}/{날짜}_{sid8}.jsonl`에 prompt/file/cmd/skill 항목을 쌓는다. 경로 규칙은 `.claude/hooks/lib/log-path.mjs` 한 곳에만 있다.
- 세션 종료(`/clear` 포함) 시 `session-end.mjs`가 detached 자식으로 `.claude/hooks/lib/session-export.mjs`를 실행 → 조각 전체를 md로 렌더(민감정보 마스킹, DataviewJS 무력화) → `gh api`로 설정된 레포의 `{pathPrefix}/{branch_key}/{날짜}_{sid8}.md`에 업로드.
- **프로젝트별 opt-in**: 하네스는 여러 레포가 공유하므로 프로젝트 루트(`.claude/` 아래가 아님 — `.claude`는 하네스로 가는 심볼릭 링크)에 `.session-export.json`이 있어야만 업로드한다. 파일이 없거나 형식이 틀리면 조용히 아무것도 하지 않는다.

  ```json
  { "repo": "KUSITMS-BOTEM/BOTEM-PLAN", "pathPrefix": "FE/session-log" }
  ```

  `repo`는 `owner/name`, `pathPrefix`는 `..`·선행 `/`·역슬래시 금지.

- 실패하면 다음 세션 시작 시 `cleanup-session-logs.mjs`가 재시도한다 (`.ended` 마커가 있거나 30분 이상 비활성인 세션만).
- 업로드 기록: `.dev/session-logs/.export-state.json`. jsonl은 이동·삭제하지 않는다 (14일 + 업로드 완료 시 삭제, 미업로드는 30일 초과 시 경고 후 삭제).
- 전제: `gh auth login` + BOTEM-PLAN 쓰기 권한. 미설치/미인증이면 조용히 건너뛴다.
- 끄기: 환경변수 `BOTEM_SESSION_EXPORT=0`.

## 금지

- jsonl 파일을 수정·이동·삭제하지 말 것 (리뷰 게이트가 같은 파일을 읽는다)
- md를 직접 작성하거나 jsonl에 없는 내용을 추가하지 말 것 — 항상 export 스크립트로 렌더

## 절차

### 1. 대상 세션 선택

인자로 sid(앞 8자리)가 주어지면 그대로 사용. 없으면 최근 로그를 보여주고 사용자에게 고르게 한다:

```bash
find .dev/session-logs -name "*.jsonl" -exec ls -t {} + | head -5
```

파일명 `{날짜}_{sid8}.jsonl`의 `sid8`이 대상이다.

### 2. 업로드

```bash
node .claude/hooks/lib/session-export.mjs <sid8>
```

- 성공: `[session-export] <sid8> → <repo>/<경로>` (exit 0)
- 아무 출력 없이 exit 0: `.session-export.json` 미설정 또는 `BOTEM_SESSION_EXPORT=0`
- 실패: stderr에 사유 1줄 (exit 1). `gh auth status`와 BOTEM-PLAN 쓰기 권한을 확인하도록 안내한다.

### 3. 완료 보고

스크립트 출력 한 줄을 그대로 전달한다.

## 배포 노트

- **Windows 폴백**: `settings.json`의 훅 command는 `node "$CLAUDE_PROJECT_DIR/.claude/hooks/..."` 형태다. Windows 훅 실행 셸에서 `$CLAUDE_PROJECT_DIR`가 확장되지 않아 훅이 실패하면, command만 기존 상대경로(`node .claude/hooks/...`)로 되돌린다. 스크립트 내부 경로 계산은 `process.env.CLAUDE_PROJECT_DIR ?? process.cwd()`라 그대로 동작한다.
- **detached HEAD 경로 변경**: 브랜치가 없는 상태의 로그는 이제 `.dev/session-logs/_detached/`에 쌓인다 (이전에는 루트 직속). 전환 직후 진행 중이던 세션 1회는 게이트가 이전 경로를 못 읽을 수 있다 (영향 미미). 루트 직속 구 로그도 export는 계속 수집한다.
