# .github 하위 파일 삭제 시 상위 폴더까지 삭제하는 실수

> 작성일: 2026-06-21
> 브랜치: `chore/deploy-prep`
> 결론: **특정 파일만 삭제할 때는 해당 파일 경로만 지정. 빈 폴더 정리를 위해 상위 디렉토리에 -Recurse 금지.**

## 증상 / 문제

`supabase-keepalive.yml` 하나를 삭제한 뒤, `workflows/` 폴더가 비었다는 이유로
`Remove-Item -Recurse .github`를 실행 → `.github/ISSUE_TEMPLATE/custom.md`,
`.github/PULL_REQUEST_TEMPLATE.md`, `.github/workflows/chromatic.yml` 전부 삭제됨.

## 원인 / 패턴

- "빈 폴더 정리"를 목적으로 상위 디렉토리에 `-Recurse`를 적용
- `.github` 폴더에 다른 파일이 있는지 사전 확인 없이 삭제 진행

## 결론 및 참고

- 특정 파일 삭제 시 **반드시 해당 파일 경로만 지정** (`rm "경로/파일명"`)
- 상위 폴더 삭제 전 `ls -R` 또는 `git ls-tree HEAD <폴더>`로 내용물 먼저 확인
- 빈 디렉터리는 git이 추적하지 않으므로 "빈 폴더 정리" 자체가 불필요
- 복원: `git checkout HEAD -- .github` (커밋된 상태였을 때만)

## 주의 — 훅은 이걸 막지 않는다 (2026-08-28 확인)

`.claude/hooks/check-cli-security.mjs`의 파괴적 삭제 룰은 프로젝트 **밖** 경로(`/`, `~`, `..`, 드라이브 문자)만 검사한다. 프로젝트 안쪽 대상은 그대로 통과한다. 정규식을 직접 실행해 확인:

```
rm -rf .github        → 통과 (차단 안 됨)
rm -rf src/components → 통과 (차단 안 됨)
```

`.github`는 한술 더 떠서, 두 번째 룰의 부정 전방탐색 `(?!.*(node_modules|\.git))`이 `.github` 안의 `.git` 문자열에 걸려 룰 자체가 무력화된다. 즉 이 사고를 막는 건 훅이 아니라 위 절차뿐이다.
