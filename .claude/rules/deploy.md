---
description: 배포 관련 주의사항 (next.config·vercel 설정 변경 시 필독)
paths:
  - "next.config.*"
  - "package.json"
  - "vercel.json"
  - ".github/workflows/**"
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

## Lighthouse CI (`lighthouse.yml`)

PR마다 matrix로 세 설정을 재고, job별로 PR 코멘트를 남긴다. `lighthouserc.mock.json`은 URL이 많아 job 3개가 나눠 잰다(`matrix.shard`). 점수 기준은 `warn`이라 PR을 막지 않는다.

| 설정 | 빌드 | 방문자 | 측정 대상 |
| --- | --- | --- | --- |
| `lighthouserc.json` | 실제 | 비회원 | `/` |
| `lighthouserc.mock.json` | MSW | 회원(`Cookie: isLoggedIn=true` 헤더) | `/home`, `/friends`, `/wish/request`, `/wish/recommended`, `/my/profile`, `/funding/12`, `/share/12`, `/share/92`(→ `/gift`) |
| `lighthouserc.guest.json` | MSW | 비회원(쿠키 없음) | `/share/profile/2`, `/share/92`(→ `/gift`) |

- 측정 전에 `.github/scripts/calibrateLighthouseCpu.mjs`가 러너 CPU를 재서 감속 배율을 정한다. `lighthouserc*.json`에 `cpuSlowdownMultiplier`를 적어도 덮어쓴다([근거](../../docs/decisions/lighthouse_ci_cpu_calibration_per_run.md)).
- MSW 빌드에는 `NEXT_PUBLIC_API_BASE_URL`을 절대 주소로 넣는다. 빼면 공유 페이지가 오류 화면으로 측정되는데 점수는 높게 나온다.
- 측정 URL을 추가하면 점수만 보지 말고 리포트의 LCP 요소로 실제 화면인지 확인한다.

## 참고

- 빌드·테스트·lint 명령 → [CLAUDE.md](../../CLAUDE.md)의 「산출물 / 검증」
