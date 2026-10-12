# `tsc --noEmit -p .`가 항상 통과로 보이지만 아무것도 검사하지 않음

> 작성일: 2026-09-22
> 브랜치: `feat/54-recent-block-api`
> 결론: **루트 `tsconfig.json`은 `files: []` + `references`만 있는 솔루션 파일이라, `-p .`로 돌리면 exit 0·무출력으로 항상 "통과"처럼 보이지만 실제 `src/` 앱 코드를 전혀 타입체크하지 않는다. `-p tsconfig.app.json`(또는 `pnpm build`, 즉 `tsc -b`)으로 돌려야 한다.**

## 증상 / 문제

세션 내내 `npx tsc --noEmit -p .`를 돌려서 "tsc 통과"라고 보고했는데, 실제로는 `src/widgets/seed-pool/helpers.ts`에 진짜 TS2740 에러(제네릭 타입 추론 문제)가 있었다. 이 에러는 VSCode(에디터의 TS 서버)에서는 바로 잡혔지만, 같은 커맨드를 CLI로 반복 실행해도 매번 exit code 0에 출력이 없었다.

## 원인 / 패턴

루트 `tsconfig.json`이 다음과 같은 **솔루션(참조 전용) 파일**이다.

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

`files: []`라 이 tsconfig 자체로는 검사할 파일이 없다. `tsc --noEmit -p .`처럼 `-b`(build 모드) 없이 이 파일을 직접 가리키면, tsc는 "검사할 파일이 없음" 상태로 조용히 성공 종료한다 — 참조된 프로젝트(`tsconfig.app.json` 등)로 내려가서 실제 앱 코드를 검사하지 않는다. 에러도, 경고도, 아무 출력도 없이 그냥 exit 0이라 "통과했다"고 착각하기 쉽다.

VSCode의 TS 서버는 열린 파일이 속한 프로젝트(`tsconfig.app.json`)를 직접 찾아 들어가므로 정상적으로 에러를 잡아낸다 — 그래서 에디터와 CLI 결과가 어긋났다.

## 배제한 가설

- 처음엔 IDE 전용 표시(맞춤법 검사 등)로 오인했다 — 실제로는 진짜 TS 에러였고, CLI 커맨드 자체가 잘못된 프로젝트를 가리키고 있었다.

## 결론 및 참고

- 타입 검사는 반드시 `npx tsc --noEmit -p tsconfig.app.json` 또는 `pnpm build`(`package.json`의 build 스크립트가 `tsc -b`)로 돌린다. 절대 `-p .`(루트) 단독으로 검사가 끝났다고 판단하지 않는다.
- 이 문제는 `tsc -b`(build 모드)를 썼다면 애초에 안 생겼을 것이다 — 루트에서 검사하려면 `-p .` 대신 `-b .`를 쓰거나, 애초에 실제 앱 tsconfig를 직접 지정한다.
- 관련: [[palgam-ts6-strict]] — 같은 저장소의 tsc 버전·null-safety 동작 관련 기존 메모리에 이 트랩도 함께 기록해 두었다.
