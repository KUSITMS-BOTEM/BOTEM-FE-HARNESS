# 하네스 공유 방식: git submodule + 심볼릭 링크 + 자동 동기화 훅

> 작성일: 2026-10-13

## 맥락

PALGAM-FE(Trend Scout) 프로젝트는 완성되어 더 이상 작업하지 않는다. 거기서 쓰던 하네스 구조(`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.dev/`, `docs/`)가 유용해서 신규 프로젝트 BOTEM-FE(public repo)로 재사용하기로 했다.

제약:

- 하네스 수정사항이 public인 BOTEM-FE 커밋 히스토리에는 안 들어가고, private 레포 `KUSITMS-BOTEM/BOTEM-FE-HARNESS`에만 쌓여서 프론트엔드 팀원 전체가 동일 버전을 공유해야 한다.
- `CLAUDE.md`·`.claude/`·`.dev/`·`docs/`가 전부 BOTEM-FE **루트**에 있어야 Claude Code 같은 툴이 인식하는데, git submodule은 "경로 하나 = 레포 하나"만 연결할 수 있어 루트의 여러 항목을 쪼개 개별 연결할 수 없다.

## 결정

하네스 레포 전체를 숨김 폴더 `.harness/` 하나에 git submodule로 연결하고, 필요한 항목만 루트에 **심볼릭 링크**로 노출한다(`CLAUDE.md`, `.claude`, `.dev`, `docs` → `.harness/` 내부).

여기서 멈추면 "하네스는 고쳤는데 push를 깜빡" 같은 사고가 반복되므로, 반영을 사람의 기억에 맡기지 않도록 자동화 장치 3개를 추가했다:

1. **`.husky/pre-commit`** — `.harness`에 미반영 변경(M/U)이나 push 안 된 커밋이 있으면 BOTEM-FE 쪽 커밋 자체를 차단하고 `/harness-sync` 실행을 안내.
2. **`.husky/post-merge`** — `git pull`(터미널이든 GUI든) 직후 `git submodule update --init --recursive`를 자동 실행. 받는 쪽은 아무것도 안 해도 하네스가 최신화됨.
3. **`harness-sync` 스킬**(`.harness/.claude/skills/harness-sync/SKILL.md`) — `.harness` 안의 미반영 변경을 감지해 하네스 레포에 커밋+push. `commit` 스킬이 0단계에서 항상 먼저 호출하므로, 평소처럼 `/commit`만 쓰면 하네스 쪽까지 자동으로 처리됨.

## 근거

- symlink는 "루트에 그 파일이 있어야 인식"하는 툴 쪽 제약을 그대로 만족시키면서, 실제 콘텐츠는 private 레포로 격리할 수 있다.
- pre-commit 훅이 "하네스에 push 안 된 변경이 있는데 포인터만 커밋"하는 사고를 구조적으로 막는다 — 사람이 기억하지 않아도 됨.
- post-merge 훅 덕분에 하네스를 고치지 않는 팀원은 지금 워크플로(그냥 pull, 그냥 `/commit`)를 하나도 바꾸지 않아도 된다. 바뀐 하네스가 자동으로 따라온다.

## 버린 대안

- **흔적 없는 pull 스크립트 방식(submodule 미사용)**: `.gitmodules`에 `BOTEM-FE-HARNESS` 레포 이름·URL이 public인 BOTEM-FE에서 그대로 보이는 노출(내용은 private이라 접근 불가, 존재만 노출)을 피할 수 있다. 하지만 `git pull` 한 번으로 자동 동기화되는 지금의 편의를 포기해야 해서 보류. 이 노출이 문제 된다면 재검토 대상.
- **`AGENTS.md`도 symlink로 동기화**: BOTEM-FE의 `AGENTS.md`는 `next dev`가 `BEGIN:nextjs-agent-rules`/`END:nextjs-agent-rules` 블록을 자동으로 쓰고 재생성하는 실제 파일인데, 하네스 쪽 `AGENTS.md`는 `@CLAUDE.md` 한 줄짜리 참조 파일이다. 심링크로 덮으면 Next.js가 관리하는 내용이 사라지고 `next dev` 실행마다 충돌 위험이 있어 영구 제외, 현상태 유지.

## 영향

### 앞으로 하네스 구조가 바뀔 때 따라야 하는 절차

**A. 하네스 내용을 직접 고치는 사람**

1. `.harness/` 디렉터리 안에서 평소처럼 작업한다 (`CLAUDE.md`, `.claude/`, `docs/` 등).
2. BOTEM-FE 루트에서 평소처럼 `/commit`만 호출한다 — 0단계에서 `harness-sync`가 자동 실행되어 `.harness` 변경을 하네스 레포에 먼저 커밋+push하고, 이어서 BOTEM-FE 루트의 포인터 변경을 커밋한다.
3. `.harness` 변경을 반영하지 않고 BOTEM-FE 루트 커밋을 시도하면 `pre-commit` 훅이 차단하고 `/harness-sync` 실행을 안내한다 — 깜빡해도 구조적으로 막힌다.

**B. 하네스 변경을 받는 쪽(팀원)**

1. 평소처럼 `git pull`(터미널) 또는 GUI 클라이언트(SourceTree, VSCode, Fork 등)에서 pull만 받는다.
2. `post-merge` 훅이 자동으로 `git submodule update --init --recursive`를 실행해 추가 명령 없이 하네스가 최신 버전으로 갱신된다.
3. 예외는 신규 클론일 때뿐이다: `git clone --recurse-submodules <주소>` 또는 클론 후 `git submodule update --init --recursive`를 한 번 수동 실행해야 한다.

즉, **팀원 입장에서 바뀌는 건 없다** — 평소 쓰던 커밋 스킬과 GUI pull이 그대로 하네스 동기화를 처리한다. 다만 이게 가능한 이유는 위 세 자동화 장치가 그 경계를 각각 담당하기 때문이다.

### 미해결 / 주의

- Windows에서 symlink가 기본 비활성일 수 있다(`git config core.symlinks true` + 개발자 모드 또는 관리자 권한 필요). 팀원 중 Windows 사용자가 있다면 사전 확인 필요 — 아직 미검증.
- `AGENTS.md`는 영구히 동기화 대상 제외 (버린 대안 참고).

### 관련 문서

- `.harness/.claude/skills/harness-sync/SKILL.md`, `.harness/.claude/skills/commit/SKILL.md`
- `.husky/pre-commit`, `.husky/post-merge`
