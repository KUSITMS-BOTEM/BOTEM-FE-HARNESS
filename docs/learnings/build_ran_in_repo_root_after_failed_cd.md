# 임시 폴더에서 돌리려던 빌드가 레포 루트에서 실행됨

> 작성일: 2026-12-01
> 브랜치: `refactor/287-complete-page-performance`
> 결론: **`cd`가 성공한 것을 확인한 뒤에만 빌드한다. `a && cd x && b; c`는 앞이 실패하면 `c`가 원래 폴더에서 돈다**

## 증상 / 문제

레포를 임시 폴더에 복사해 측정용 환경변수로 `pnpm build`를 돌리려 했는데, 레포 루트의 `.next/`가 측정용 빌드로 덮였다. 루트 `.next/`를 쓰던 `next start` 서버는 HTML은 200이지만 JS 청크 일부가 404였다. `next dev`는 `.next/dev`를 써서 영향이 없었다.

## 원인 / 패턴

- `git archive HEAD | tar -x`가 Windows Git Bash에서 심볼릭 링크(`.claude`, `.dev`, `CLAUDE.md`, `docs` → `.harness/...`)를 만들지 못해 실패했다. `.harness` 서브모듈 내용은 아카이브에 없어 링크 대상이 없다.
- 명령이 `... | tar && cp ... && cd "$APP" && pnpm install; ... pnpm build` 형태라, 실패 뒤 `cd`는 건너뛰고 `;` 뒤의 빌드는 레포 루트에서 실행됐다.

## 결론 및 참고

```bash
set -e -o pipefail
git archive HEAD -- . ':(exclude).claude' ':(exclude).dev' ':(exclude)CLAUDE.md' ':(exclude)docs' | tar -x -C "$APP"
cd "$APP" || exit 1
case "$PWD" in *scratchpad/app) ;; *) echo "wrong dir $PWD"; exit 1 ;; esac
pnpm build
```

덮어쓴 `.next/`는 원래 환경변수로 다시 빌드하고 서버를 재시작해야 한다.
