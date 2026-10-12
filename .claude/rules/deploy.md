---
description: 배포 관련 주의사항 (vite.config·vercel 설정 변경 시 필독)
paths:
  - 'vite.config.*'
  - 'package.json'
  - 'vercel.json'
  - '.github/workflows/**'
---

# Deploy

## 배포 직전 체크리스트

- `.env`에 넣은 값이 전부 **클라이언트에 노출돼도 되는 값**인지 확인 (`VITE_` 접두사가 붙으면 번들에 그대로 박힌다).
- Vercel 프로젝트 환경변수에 API base URL이 등록돼 있는지 확인 — `.env.local`은 로컬 전용이라 배포에 반영되지 않는다.
- `pnpm build` 통과 확인 (`tsc -b` 타입 에러가 빌드를 막는다).
- 백엔드 CORS 허용 도메인에 배포 URL이 포함돼 있는지 확인.

## 빌드 주의

- Node `>=22.12.0` / pnpm `>=10` (package.json `engines`) — Vercel 프로젝트의 Node 버전을 여기에 맞출 것.
- 빌드 명령 `pnpm build` (= `tsc -b && vite build`), Output Directory는 `dist/`.
- `src/routeTree.gen.ts`는 TanStack Router가 생성하는 산출물이다. 직접 수정하지 말 것 (ESLint·Prettier 대상에서도 제외돼 있다).
- SPA라 딥링크 새로고침 시 404가 나면 SPA fallback(rewrite) 설정을 확인한다.
- `vite.config.ts`에는 빌드 설정과 Vitest 설정(`test` 블록)이 함께 있다. 한쪽을 고치면 `pnpm build`와 `pnpm test`를 모두 확인할 것.
- 타입만 빠르게 확인하고 싶어도 `tsc --noEmit -p .`(루트)는 쓰지 말 것 — 루트 tsconfig는 `files: []`인 솔루션 파일이라 아무것도 검사하지 않고 항상 exit 0로 끝난다. `tsc --noEmit -p tsconfig.app.json`을 쓰거나 `pnpm build`로 확인한다 ([tsc_root_tsconfig_solution_file_noop.md](../../docs/learnings/tsc_root_tsconfig_solution_file_noop.md)).

## 참고

- 빌드·테스트·lint 명령 → [CLAUDE.md](../../CLAUDE.md)의 「산출물 / 검증」
- 환경변수 방침 → [docs/plan_spec.md](../../docs/plan_spec.md) §4, [security.md](security.md)
