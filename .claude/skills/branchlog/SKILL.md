---
description: 현재 브랜치의 작업 내용을 work-log 형식 md로 정리해 BOTEM-PLAN `FE/branch-log/`에 기록하고 자동 push
---

# /branchlog

현재 브랜치에서 한 작업을 분석해 work-log 형식 문서 초안을 작성하고, 확인 후 BOTEM-PLAN 레포의 `FE/branch-log/{branch_key}.md`로 저장·커밋·push한다. BOTEM-PLAN은 레포 루트를 Obsidian vault로 여는 구조이므로, 문서는 Obsidian에서 바로 열리는 형식(frontmatter + 일반 Markdown)으로 쓴다.

## 프로젝트 설정

- 정리 대상이 아닌 브랜치: `main`, `dev`
- base 브랜치 결정 규칙: `<branch>` == `dev` 이면 base=`main`, 그 외 작업 브랜치(`feat/*`, `fix/*`, `chore/*`, `docs/*` 등)는 base=`dev` (`/pr` 스킬과 동일 로직)
- 기록 레포: `KUSITMS-BOTEM/BOTEM-PLAN` (기본 브랜치 `main`)
- 기록 경로: `FE/branch-log/{branch_key}.md` — 브랜치당 파일 1개, 재실행 시 덮어씀
- `branch_key`: 브랜치명의 `/`, `\`, `:`를 `-`로 치환 (예: `feat/12-login` → `feat-12-login`). BOTEM-PLAN README 규약과 동일.
- BOTEM-PLAN 로컬 클론 탐색 순서: 환경변수 `BOTEM_PLAN_DIR` → `../BOTEM-PLAN` (BOTEM-FE 루트 기준). `git -C <dir> remote get-url origin`이 `KUSITMS-BOTEM/BOTEM-PLAN`을 가리킬 때만 유효.
- Tags 후보값: feat / fix / chore / refactor / docs / style / test

## 절차

### 1. 브랜치 정보 수집

- `git branch --show-current` → `<branch>`
- `<branch>` 가 위 "정리 대상이 아닌 브랜치"에 포함되면 `정리할 작업 브랜치가 아닙니다.` 한 줄 출력 후 종료.
- base 결정: 위 "base 브랜치 결정 규칙" 적용.
- `git log <base>..HEAD --format="%h %s" --no-merges` — 0줄이면 `정리할 커밋 없음 (base=<base>)` 출력 후 종료. 줄 수 → `<commitCount>`.
- `git log -1 --format=%cd --date=format:%Y-%m-%d` → `<lastCommitDate>`.
- `git diff <base>...HEAD --stat` — 변경 파일 목록 확인.
- `git merge-base <base> HEAD` — 베이스 시점 해시.
- 이슈 번호: `<branch>`에 정규식 `^[a-z]+/(\d+)-` 매칭 → `<issueNo>` (매칭 안 되면 생략).
  - 매칭되면 `gh issue view <issueNo> --json title -q .title`로 이슈 제목 조회. 실패해도 재시도 없이 생략하고 진행.
- `<branch_key>` 계산: 위 "branch_key" 규칙.

### 2. 작업 정리 문서 초안 작성

`git diff <base>...HEAD`로 실제 변경 내용을 확인하며 아래 형식으로 작성한다 (frontmatter의 `status`는 4번에서 채운다):

````markdown
---
type: branch-log
branch: <branch>
branch_key: <branch_key>
base: <base>
updated: <lastCommitDate>
commits: <commitCount>
issue: <issueNo>
status: <진행중|완료>
written: YYYY-MM-DD
tags: [fe, branch-log, <tag>]
---

# <branch> 작업 정리

> 작성일: YYYY-MM-DD
> 베이스: `<base>` (<merge-base-hash> 시점)
> 관련 이슈: #<issueNo> — <이슈 제목>

## 1. 한눈에 보기

(이 브랜치가 하는 일 1-3문단 요약)

### 커밋 스택 (`<base>` → HEAD)

| 커밋   | 내용      |
| ------ | --------- |
| <hash> | <message> |

### 변경 파일 요약

| 파일   | 종류      | 역할   |
| ------ | --------- | ------ |
| <path> | 신규/수정 | <역할> |

## 2. ~ N-1. 영역별 상세

(커밋을 의미 단위로 그룹화해 구현 패턴·구조·호출 관계 설명. 필요 시 호출 그래프를 코드블록으로 포함)

## N. 교훈 / 참고 / 알려진 한계

- <발견한 패턴, 제약, TODO>

## 세션 로그

```dataview
TABLE date, session
FROM "FE/session-log"
WHERE contains(branch_keys, "<branch_key>")
SORT date DESC
```
````

- 이슈가 없으면 frontmatter `issue` 키와 `관련 이슈` 줄을 생략한다.
- 추측 금지 — `git diff`/`git log`로 확인되지 않는 내용은 쓰지 않는다.
- Obsidian 호환: 본문은 일반 Markdown만 쓴다 (Notion 전용 문법 `{toggle="true"}`, `<br>` 등 금지). `##` 헤딩은 Obsidian에서 접기가 되므로 별도 토글 처리 불필요.
- 보안: ` ```dataviewjs ` 펜스는 쓰지 않으며, diff 인용 중 나오면 펜스 언어를 `text`로 바꾼다. 인라인 `` `$= `` 는 `` `\$= `` 로 이스케이프. 토큰·키·비밀번호 형태 값은 `***`로 마스킹.
- 전체 초안을 출력한다.

### 3. 사용자 확인

`AskUserQuestion`:

- 질문: `위 내용으로 BOTEM-PLAN FE/branch-log에 기록하고 push할까요?`
- 선택지: `Yes` / `수정 필요` (의견 반영 후 2번 재작성) / `취소`

### 4. 속성 값 결정

- **tag**: `<branch>` prefix → 위 "Tags 후보값" 중 하나. frontmatter `tags`에 넣는다.
- **status**: `AskUserQuestion` — `진행중` / `완료`.
- **written**: 오늘 날짜 (KST, ISO).

### 5. 파일 저장 및 push

BOTEM-PLAN 로컬 클론을 위 "탐색 순서"로 찾는다 → `<planDir>`.

**A. 로컬 클론이 있으면**

1. `git -C <planDir> status --porcelain` — 출력이 있으면(사용자의 미커밋 변경) 건드리지 않고 B로 전환.
2. `git -C <planDir> pull --rebase --quiet origin main`
3. `<planDir>/FE/branch-log/<branch_key>.md`가 이미 있으면 `AskUserQuestion`: `이미 "<branch>" 기록이 있습니다. 덮어쓸까요?` — `덮어쓰기` / `취소`
4. Write 도구로 `<planDir>/FE/branch-log/<branch_key>.md` 작성 (2번 초안 + 4번 값).
5. 커밋·push:
   ```bash
   git -C <planDir> add FE/branch-log/<branch_key>.md
   git -C <planDir> commit -m "[DOCS] branch-log: <branch>"
   git -C <planDir> push origin main
   ```
   - 내용이 동일해 커밋할 게 없으면 `변경 없음` 보고 후 종료.
   - push가 non-fast-forward로 거절되면 `pull --rebase` 후 push를 최대 2회 재시도. 그래도 실패하면 로컬 커밋을 남긴 채 오류를 보고하고 종료.

**B. 로컬 클론이 없거나 미커밋 변경이 있으면 — GitHub API로 직접 커밋**

1. 초안을 BOTEM-FE `.dev/branchlog-<branch_key>.md`에 Write로 저장 (임시 파일).
2. 기존 파일 sha 조회:
   ```bash
   gh api "repos/KUSITMS-BOTEM/BOTEM-PLAN/contents/FE/branch-log/<branch_key>.md?ref=main" --jq .sha
   ```
   성공하면 기존 기록이 있는 것 → A-3과 같은 덮어쓰기 확인.
3. 업로드:
   ```bash
   gh api --method PUT "repos/KUSITMS-BOTEM/BOTEM-PLAN/contents/FE/branch-log/<branch_key>.md" \
     -f message="[DOCS] branch-log: <branch>" \
     -f branch=main \
     -f content="$(base64 < .dev/branchlog-<branch_key>.md | tr -d '\n')" \
     [-f sha=<sha>]   # 기존 파일이 있을 때만
   ```
4. 성공하면 임시 파일 삭제. 실패하면 임시 파일을 남기고 경로와 함께 오류 보고 (`gh auth status`·BOTEM-PLAN write 권한 확인 안내).
5. A-1에서 전환된 경우: 로컬 클론은 원격보다 뒤처지므로 `Obsidian Git pull 또는 git pull 필요` 안내를 덧붙인다.

### 6. 완료 보고

```
✅ BOTEM-PLAN branch-log 기록 완료
- 브랜치: <branch>
- 파일: FE/branch-log/<branch_key>.md
- 방식: 로컬 클론 push | GitHub API
- 커밋: <commit hash 또는 URL>
- Obsidian: vault에서 pull 후 FE/branch-log/<branch_key>.md
```

## 금지

- `.env*` 파일 접근 금지.
- BOTEM-PLAN의 `FE/branch-log/<branch_key>.md` 외 파일 생성·수정·커밋 금지. 사용자의 미커밋 변경을 stash/reset/덮어쓰기 금지.
- BOTEM-PLAN에 `--force` push 금지.
- BOTEM-FE 레포에서 `git commit`, `git push`, PR 생성 금지.
- 빌드/테스트/lint 등 부수 작업 금지.
- 추측으로 작성하지 말 것 — `git diff`/`git log`로 확인된 내용만 기록.
