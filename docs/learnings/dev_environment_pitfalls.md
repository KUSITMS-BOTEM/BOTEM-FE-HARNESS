# 작업 환경에서 반복된 실수 모음 (삭제·복원·빌드 경로·AskUserQuestion)

> 작성일: 2026-12-03 (2026-06-09 ~ 2026-12-01 기록 5건을 합침)
> 결론: **파괴적 명령은 대상 경로를 먼저 확인하고, 쉘 체인은 `cd` 성공을 확인한 뒤에만 이어 간다**

## 1. 폴더 하나를 지우려다 형제 파일까지 사라짐

`supabase-keepalive.yml` 하나를 지운 뒤 `workflows/`가 비었다는 이유로 `Remove-Item -Recurse .github`를 실행해 `.github/ISSUE_TEMPLATE`, `PULL_REQUEST_TEMPLATE.md`, 다른 워크플로가 전부 삭제됐다.

- 특정 파일은 해당 파일 경로만 지정해 지운다. 상위 폴더 삭제 전에 `ls -R` 또는 `git ls-tree HEAD <폴더>`로 내용물을 확인한다.
- 빈 디렉터리는 git이 추적하지 않아 "빈 폴더 정리"는 필요 없다.
- 복원: `git checkout HEAD -- .github`(커밋된 상태였을 때만).
- 훅은 이걸 막지 않는다(2026-08-28 확인). `check-cli-security.mjs`의 파괴적 삭제 룰은 프로젝트 **밖** 경로(`/`, `~`, `..`, 드라이브 문자)만 검사해 `rm -rf .github`, `rm -rf src/components`는 통과한다. 이 사고를 막는 건 훅이 아니라 위 절차다.

## 2. 파일을 되돌렸는데 HEAD가 아니라 예전에 스테이징한 내용으로 복원됨

`git checkout -- <file>`은 워킹트리를 **인덱스**로 복원한다. 스테이지에 손상본이 올라가 있으면 복원해도 손상본이 남는다. HEAD까지 완전히 되돌리려면:

```
git restore --source=HEAD -- <file>
git restore --staged <file>
```

(이 건은 PowerShell로 한국어 `.md`를 `WriteAllText(…, Encoding.UTF8)`로 쓰다 BOM이 붙고 첫 줄 `---`이 손상된 데서 시작됐다. PowerShell로 쓸 때는 `New-Object System.Text.UTF8Encoding $false`로 BOM 없는 인스턴스를 쓴다. 반대로 한글 리터럴이 든 `.ps1` 소스는 BOM이 있어야 PowerShell 5.1이 UTF-8로 읽는다. 지금 훅은 전부 Node `.mjs`라 해당하지 않는다.)

## 3. 세션이 길어진 뒤 AskUserQuestion에 넣은 긴 한글이 다른 음절로 깨짐

`/commit`이 커밋 메시지 전문(여러 줄 한글)을 `question` 필드에 넣었더니, 세션이 길어진 뒤 사용자에게 `[FEAT] 사크얠사랑 냠엄 펌눜 …`처럼 음절이 통째로 바뀌어 전달됐다(원문 19음절, 결과 15음절). 사용자가 고른 답이 다음 턴에 에코된 텍스트도 같이 깨져 있어 표시 문제가 아니라 tool call 파라미터를 만드는 시점의 생성 오류로 보인다. 정확한 내부 메커니즘은 확인하지 못했다.

- `question`·`options[].description`에 긴 멀티라인 한글을 통째로 넣지 않는다.
- 긴 한글 내용은 먼저 일반 메시지로 출력하고, `AskUserQuestion`은 "위 메시지로 커밋할까요?"처럼 짧게 참조한다.
- `/commit`, `/security-review`, `/pr`처럼 긴 한글 초안을 만들고 확인받는 모든 스킬에 적용한다.

## 4. 임시 폴더에서 돌리려던 빌드가 레포 루트에서 실행됨

레포를 임시 폴더에 복사해 측정용 환경변수로 `pnpm build`를 돌리려 했는데 레포 루트의 `.next/`가 덮여, 떠 있던 `next start` 서버가 HTML은 200이지만 JS 청크 일부가 404였다(`next dev`는 `.next/dev`라 영향 없음).

- 원인: `git archive HEAD | tar -x`가 Windows Git Bash에서 심볼릭 링크(`.claude`, `.dev`, `CLAUDE.md`, `docs` → `.harness/...`)를 만들지 못해 실패했다. 그런데 명령이 `... | tar && cp ... && cd "$APP" && pnpm install; ... pnpm build` 형태라, 앞이 실패하면 `cd`를 건너뛰고 `;` 뒤의 빌드가 원래 폴더에서 돈다.
- 해결:

```bash
set -e -o pipefail
git archive HEAD -- . ':(exclude).claude' ':(exclude).dev' ':(exclude)CLAUDE.md' ':(exclude)docs' | tar -x -C "$APP"
cd "$APP" || exit 1
case "$PWD" in *scratchpad/app) ;; *) echo "wrong dir $PWD"; exit 1 ;; esac
pnpm build
```

덮어쓴 `.next/`는 원래 환경변수로 다시 빌드하고 서버를 재시작해야 한다.
