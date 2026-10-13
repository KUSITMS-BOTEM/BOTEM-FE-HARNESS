---
description: 배포 관련 주의사항 (next.config·vercel 설정 변경 시 필독)
paths:
  - 'next.config.*'
  - 'package.json'
  - 'vercel.json'
  - '.github/workflows/**'
---

# Deploy

## 배포 직전 체크리스트

- `.env`에 넣은 값이 전부 **클라이언트에 노출돼도 되는 값**인지 확인 (`NEXT_PUBLIC_` 접두사가 붙으면 번들에 그대로 박힌다).
- Vercel 프로젝트 환경변수에 API base URL이 등록돼 있는지 확인 — `.env.local`은 로컬 전용이라 배포에 반영되지 않는다.
- `pnpm build` 통과 확인 (타입 에러가 빌드를 막는다).
- 백엔드 CORS 허용 도메인에 배포 URL이 포함돼 있는지 확인.

## 빌드 주의

- Node/pnpm 버전: `package.json`에 `engines` 필드가 없다 — Vercel 기본 버전을 쓰며, 버전을 고정해야 하면 `engines`를 추가한다.
- 빌드 명령 `pnpm build` (= `next build`), 결과는 `.next/`.
- `vitest.config.ts`는 빌드 설정(`next.config.ts`)과 분리된 별도 파일이다. 둘은 서로 독립적이므로 한쪽을 고쳤다고 다른 쪽을 같이 확인할 필요는 없다 — 단 `vitest.config.ts`를 고치면 `pnpm test`, `next.config.ts`를 고치면 `pnpm build`만 확인한다.

## 참고

- 빌드·테스트·lint 명령 → [CLAUDE.md](../../CLAUDE.md)의 「산출물 / 검증」
- 환경변수 방침 → [docs/plan_spec.md](../../docs/plan_spec.md) §4, [security.md](security.md)
