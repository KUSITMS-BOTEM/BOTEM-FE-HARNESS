# Trend Scout

트렌드 스카우팅 기반 AX 신사업 Seed 발굴 — 신규 가전·서비스 컨셉 아이디어 풀 구축

> 레포지토리 이름 `PALGAM`은 프로젝트 팀 이름이며, 프로젝트 이름은 위의 Trend Scout이다.

## Engineering Guidelines

가정하지 말 것. 혼란은 숨기지 말고 표면화할 것. **트레이드오프:** 속도보다 신중함 우선 — 사소한 작업은 판단에 맡김.

작업 중 상태 업데이트를 포함한 모든 텍스트 응답은 한국어로 작성할 것 (최종 보고뿐 아니라 중간 진행 멘트도 포함).

**1. Think Before Coding** — 불확실하면 가정을 명시하고 질문. 해석이 여러 개면 나열, 임의로 고르지 않음. 더 단순한 대안이 있으면 제안. 비트리비얼 작업은 Plan Mode로 승인받은 후 구현 시작.

**2. Simplicity First** — 요청한 것만 구현. 미사용 추상화·유연성·에러 핸들링 금지. "시니어가 보면 과하다 할까?"가 판단 기준.

**3. Surgical Changes** — 건드린 코드만 수정, 인접 코드/포맷은 그대로. 발견한 dead code는 삭제 대신 언급. 내 변경으로 생긴 미사용 import/변수만 정리.

**4. Goal-Driven Execution** — 작업을 검증 가능한 목표로 전환 (예: "버그 수정" → "재현 테스트 작성 후 통과시키기"). 멀티스텝 작업은 단계별 계획 + 검증 방법을 먼저 제시.

---

## 기술 스택

| 기술 스택                  | 선정 이유                                 |
| -------------------------- | ----------------------------------------- |
| React                      | 컴포넌트 기반의 효율적인 UI 개발          |
| TypeScript                 | 안정적인 타입 기반 개발                   |
| Vite                       | 빠른 개발 및 빌드 환경                    |
| pnpm                       | 효율적인 패키지 및 의존성 관리            |
| Tailwind CSS + `cn()` 조합 | 빠르고 일관된 UI 스타일링                 |
| TanStack Router            | 파일 기반 라우팅으로 URL·페이지 구조 관리 |
| TanStack Query             | 서버 상태 및 API 데이터 관리              |
| Zustand                    | 간결한 전역 상태 관리                     |
| Axios                      | 일관된 API 통신 관리                      |
| Vercel                     | 간편한 배포 및 CI/CD 환경 구성            |
| ESLint                     | 코드 품질 및 오류 관리                    |
| Prettier                   | 일관된 코드 포맷 유지                     |
| Husky                      | Git Hook을 통한 코드 품질 자동화          |
| Zod                        | 데이터 검증                               |
| MSW                        | API 목킹으로 기다리지 않고 병렬 개발      |
| Vitest                     | 단위 테스트                               |
| Playwright                 | E2E 테스트                                |

## 읽기 규칙

- 단순 질문 · 설명 요청 → 아래 **상황별 확인** 목록의 파일을 읽지 말 것. 단, 이 프로젝트의 도메인·사양에 대한 질문이면 [docs/plan_spec.md](docs/plan_spec.md)만 읽는다.
- 코드 작성 · 수정 작업 → 해당하는 항목만 Read로 읽고 시작.
- `.claude/rules/`의 룰은 매칭 파일을 **읽을 때** 자동 주입된다. 따라서 **새 파일을 처음 만들 때는** 주입이 늦으므로 [code_style.md](.claude/rules/code_style.md)를 먼저 직접 Read할 것.

## 상황별 확인

- 새 기능 설계 · 도메인 판단 시 → [docs/plan_spec.md](docs/plan_spec.md) 해당 섹션
- 기술 선택·구조 결정의 근거가 필요할 때 → [docs/decisions/README.md](docs/decisions/README.md)의 「결정」 표를 훑고, 걸리는 항목의 파일만 읽을 것
- 페이지 작업 시 → [docs/plan_spec.md](docs/plan_spec.md) 해당 페이지 사양
- 새 컴포넌트/UI 작성 시 → [docs/design.md](docs/design.md)
- 새로운/불확실한 라이브러리 API 사용 시 → context7 MCP
- 디버깅·이상 증상 발견 시 → [docs/learnings/README.md](docs/learnings/README.md)의 「증상」 표를 먼저 훑고, 걸리는 항목의 파일만 읽을 것
- 구현 패턴 참고가 필요할 때 → [docs/learnings/README.md](docs/learnings/README.md)의 「패턴」 표

## 작업 흔적

- 브랜치별 작업 내용 정리 → Notion BranchLog DB (`/branchlog`로 기록, PR 작성 전후 실행)
- 새로 알게 된 패턴 · 주의점 · 재현하기 까다로웠던 오류 기록 → [docs/learnings/](docs/learnings/) (`/learnings`). 파일 추가 시 같은 폴더 `README.md` 색인에 반드시 한 줄 추가
- 되돌리기 어렵거나 다시 논쟁날 결정 기록 → [docs/decisions/](docs/decisions/). 기록 대상 기준과 색인 규칙은 같은 폴더 `README.md` 참고
- 작업 중 임시 메모 (작업 종료 후 삭제 — 비어있는 게 정상 상태) → [.dev/scratchpad/](.dev/scratchpad/)
- `.dev/` 하위는 전부 git 미추적 로컬 전용 (세션 로그 · 스크래치패드)

## 산출물 / 검증

- 빌드: `pnpm build`, 결과 `dist/`
- 단위 테스트: `pnpm test` (Vitest) — 대상 파일과 같은 폴더의 `__tests__/`에 co-location. 설정은 `vite.config.ts`의 `test` 블록 + `vitest.setup.ts`
- E2E: `pnpm e2e` (Playwright), UI 모드는 `pnpm e2e --ui` — 스펙은 `e2e/`
- Lint: `pnpm lint`
- 장시간 명령(`pnpm build` / `pnpm test` / `pnpm lint`)은 `run_in_background: true`로 실행

## 자동 리뷰 게이트

훅이 아래를 강제한다. 차단 메시지를 받으면 우회하지 말고 해당 스킬을 실행할 것.

- `src/components/`·`src/widgets/`·`src/hooks/`·`src/utils/` 변경에 대응 테스트가 없으면 턴 종료 시 `/test` 지시 (세션당 1회)
- `src/api/`·인증·`.env` 변경 시 턴 종료 시 `/security-review` 지시 (세션당 1회)
- `/quality-review` 없이 `gh pr create`·`/pr` 실행 시 **차단**
- `/e2e`는 게이트 없음 — 사용자가 요청할 때만 실행

## 영구 금지

- `git add -A` / `git add .` (민감 파일 우회 위험)
- `--no-verify`, `--amend`, `--no-gpg-sign`
- `.env.example` 제외 `.env.*` 직접 수정
- API key에 `VITE_` 접두사 (클라이언트 번들에 노출됨)
- OMC `ralph` / `ralplan` 스킬 추천 · 실행 (토큰 비용)
