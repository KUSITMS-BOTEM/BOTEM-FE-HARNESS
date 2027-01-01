# 보탬

퍼스널 크라우드 펀딩 서비스 — 선물하고 싶은 대상을 위해 여러 명이 함께 돈을 모아, 가격 부담 없이 그 사람이 정말 원하는 선물을 줄 수 있게 한다.

## Engineering Guidelines

가정하지 말 것. 혼란은 숨기지 말고 표면화할 것. **트레이드오프:** 속도보다 신중함 우선 — 사소한 작업은 판단에 맡김.

작업 중 상태 업데이트를 포함한 모든 텍스트 응답은 한국어로 작성할 것 (최종 보고뿐 아니라 중간 진행 멘트도 포함).

**1. Think Before Coding** — 불확실하면 가정을 명시하고 질문. 해석이 여러 개면 나열, 임의로 고르지 않음. 더 단순한 대안이 있으면 제안. 비트리비얼 작업은 Plan Mode로 승인받은 후 구현 시작.

**2. Simplicity First** — 요청한 것만 구현. 미사용 추상화·유연성·에러 핸들링 금지. "시니어가 보면 과하다 할까?"가 판단 기준.

**3. Surgical Changes** — 건드린 코드만 수정, 인접 코드/포맷은 그대로. 발견한 dead code는 삭제 대신 언급. 내 변경으로 생긴 미사용 import/변수만 정리.

**4. Goal-Driven Execution** — 작업을 검증 가능한 목표로 전환 (예: "버그 수정" → "재현 테스트 작성 후 통과시키기"). 멀티스텝 작업은 단계별 계획 + 검증 방법을 먼저 제시.

---

## 기술 스택

| 기술 스택                  | 선정 이유                                            |
| -------------------------- | ---------------------------------------------------- |
| React                      | 컴포넌트 기반의 효율적인 UI 개발                     |
| TypeScript                 | 안정적인 타입 기반 개발                              |
| Next.js                    | App Router 기반 파일 라우팅 + 서버 컴포넌트/SSR 지원 |
| pnpm                       | 효율적인 패키지 및 의존성 관리                       |
| Tailwind CSS + `cn()` 조합 | 빠르고 일관된 UI 스타일링                            |
| TanStack Query             | 서버 상태 및 API 데이터 관리                         |
| Zustand                    | 간결한 전역 상태 관리                                |
| ky                         | 가볍고 간결한 API 통신 관리                          |
| Vercel                     | 간편한 배포 및 CI/CD 환경 구성                       |
| oxlint + ESLint            | 코드 품질 및 오류 관리                               |
| Prettier                   | 일관된 코드 포맷 유지                                |
| Husky                      | Git Hook을 통한 코드 품질 자동화                     |
| MSW                        | API 목킹으로 기다리지 않고 병렬 개발                 |
| Vitest                     | 단위 테스트                                          |
| Playwright                 | E2E 테스트                                           |
| Storybook                  | 컴포넌트 단위 개발·시각 테스트                       |
| Chromatic                  | Storybook 기반 시각 회귀 테스트·UI 리뷰              |
| Testing Library + axe-core | 사용자 관점 컴포넌트 테스트, 접근성 자동 검사        |
| Lighthouse CI              | 페이지 성능 측정·회귀 감시                           |
| React Compiler             | 자동 메모이제이션으로 수동 memo 최소화               |
| Framer Motion · Lottie     | 화면 전환·인터랙션 모션, 로티 애니메이션             |
| Sentry                     | 런타임 에러 수집·알림                                |
| Style Dictionary           | 디자인 토큰을 CSS 변수로 변환 (`build:tokens`)       |
| GitHub Actions             | CI, E2E, Lighthouse, Chromatic 등 자동화 워크플로    |

## 읽기 규칙

- 단순 질문 · 설명 요청 → 아래 **상황별 확인** 목록의 파일을 읽지 말 것. 단, 이 프로젝트의 도메인·사양에 대한 질문이면 BOTEM-PLAN 레포의 `PL/docs`를 확인한다 (탐색 규칙: 환경변수 `BOTEM_PLAN_DIR` → 없으면 `../BOTEM-PLAN`(이 레포 루트 기준) → `git -C <dir> remote get-url origin`이 `KUSITMS-BOTEM/BOTEM-PLAN`을 가리킬 때만 유효. 둘 다 못 찾으면 로컬 클론이 필요하다고 안내 후 중단).
- 코드 작성 · 수정 작업 → 해당하는 항목만 Read로 읽고 시작.
- `.claude/rules/`의 룰은 매칭 파일을 **읽을 때** 자동 주입된다. 따라서 **새 파일을 처음 만들 때는** 주입이 늦으므로 [code_style.md](.claude/rules/code_style.md)를 먼저 직접 Read할 것. 새 UI 컴포넌트는 [accessibility.md](.claude/rules/accessibility.md), 비동기 화면은 [async_states.md](.claude/rules/async_states.md)도 같은 이유로 직접 Read.

## 상황별 확인

- 새 기능 설계 · 도메인 판단 시 → BOTEM-PLAN의 `PL/docs` 해당 문서 (탐색 규칙은 위 「읽기 규칙」 참고)
- 기술 선택·구조 결정의 근거가 필요할 때 → [docs/decisions/README.md](docs/decisions/README.md)의 「결정」 표를 훑고, 걸리는 항목의 파일만 읽을 것
- 페이지 작업 시 → BOTEM-PLAN의 `PL/docs` 해당 페이지 사양 (탐색 규칙은 위 「읽기 규칙」 참고)
- 새 컴포넌트/UI 작성 시 → [docs/design.md](docs/design.md), [accessibility.md](.claude/rules/accessibility.md)
- 모션·제스처·누름 피드백 작업 시 → [motion.md](.claude/rules/motion.md) (디자인팀 값이 1순위, 정해지지 않은 부분만 적용)
- 서버 데이터를 보여주는 화면·API 연동 시 → [async_states.md](.claude/rules/async_states.md) (로딩·에러·빈 상태)
- 서버 데이터 조회·변경 훅 작성 시 (쿼리 키·mutation 후 반영·중복 클릭) → [tanstack_query.md](.claude/rules/tanstack_query.md)
- 성능 최적화 작업 시 → [performance.md](.claude/rules/performance.md)
- 큐시즘 평가 기준(UI/UX 30·코드 품질 25·API 15·협업 15·성능 15) 확인 시 → [docs/evaluation_criteria.md](docs/evaluation_criteria.md)
- 새로운/불확실한 라이브러리 API 사용 시 → context7 MCP
- React·Next.js 성능 점검·리뷰 시 → `/react-best-practices`
- boolean prop 증가·컴포넌트 API 설계 시 → `/composition-patterns`
- 스토리 작성·수정 시 → `/write-stories`
- 수정 후 실제 동작 확인 시 → `/next-dev-loop`
- 디버깅·이상 증상 발견 시 → [docs/learnings/README.md](docs/learnings/README.md)의 「증상」 표를 먼저 훑고, 걸리는 항목의 파일만 읽을 것
- 구현 패턴 참고가 필요할 때 → [docs/learnings/README.md](docs/learnings/README.md)의 「패턴」 표

## 작업 흔적

- 세션 로그 → 세션 종료 시 훅이 BOTEM-PLAN `FE/session-log/`에 md로 자동 업로드 (프로젝트 루트 `.session-export.json`이 있을 때만, gh 인증 필요, 끄기 `BOTEM_SESSION_EXPORT=0`). 실패한 세션 재업로드·Windows 폴백은 `/sessionlog` 스킬 참고
- 브랜치별 작업 내용 정리 → BOTEM-PLAN `FE/branch-log/{branch_key}.md` (`/branchlog`로 기록·자동 push, PR 작성 전후 실행. Obsidian vault에서 열람)
- 새로 알게 된 패턴 · 주의점 · 재현하기 까다로웠던 오류 기록 → [docs/learnings/](docs/learnings/) (`/learnings`). 파일 추가 시 같은 폴더 `README.md` 색인에 반드시 한 줄 추가
- 성능 최적화·트러블슈팅을 해결했을 때 → [docs/troubleShootings/](docs/troubleShootings/)에 `문제 상황 → 과정 → 해결 → 개선 결과(전후 수치 + 측정 도구)` 순으로 한 건당 파일 하나(snake_case `.md`)를 작성한다(양식은 같은 폴더 `README.md`). 프로젝트 종료 후 회고용이다. 파일 추가 시 같은 폴더 `README.md` 색인에 반드시 한 줄 추가. 수치를 측정하지 않았다면 지어내지 말고 `미측정`으로 적고 측정 방법을 남긴다
- 되돌리기 어렵거나 다시 논쟁날 결정 기록 → [docs/decisions/](docs/decisions/). 기록 대상 기준과 색인 규칙은 같은 폴더 `README.md` 참고
- `.claude/skills/`·`.claude/rules/`·`.claude/hooks/`에 파일을 추가·변경하면 같은 폴더 `README.md`에 그 파일이 무슨 내용이고 어떤 상황에 어떤 동작을 하는지 반드시 한 줄 이상 적는다
- 작업 중 임시 메모 (작업 종료 후 삭제 — 비어있는 게 정상 상태) → [.dev/scratchpad/](.dev/scratchpad/)
- `.dev/` 하위는 전부 git 미추적 로컬 전용 (세션 로그 · 스크래치패드)

## 산출물 / 검증

- 빌드: `pnpm build`, 결과 `.next/`
- 단위 테스트: `pnpm test` (Vitest) — 대상 파일과 같은 폴더의 `__tests__/`에 co-location. 설정은 `vitest.config.ts`의 `unit` 프로젝트 + `vitest.setup.ts` (환경 `jsdom`). 같은 설정 파일의 `storybook` 프로젝트는 Storybook 스토리를 검증하는 별도 프로젝트다
- E2E: `pnpm e2e` (Playwright), UI 모드는 `pnpm e2e --ui` — 스펙은 `e2e/`. 기능 흐름이 완성된 뒤 첫 스펙을 추가한다(현재 비어 있음)
- Lint: `pnpm lint`
- 장시간 명령(`pnpm build` / `pnpm test` / `pnpm e2e` / `pnpm lint`)은 `run_in_background: true`로 실행
- 스킬에 적힌 셸 명령(HEREDOC 등 POSIX 문법)은 Windows에서도 PowerShell이 아니라 Bash 도구로 실행

## 자동 리뷰 게이트

훅이 아래를 강제한다. 차단 메시지를 받으면 우회하지 말고 해당 스킬을 실행할 것.

- `src/components/`·`src/widgets/`·`src/hooks/`·`src/utils/` 변경에 대응 테스트가 없으면 턴 종료 시 `/test` 지시 (세션당 1회)
- `src/apis/`·인증·`.env` 변경 시 턴 종료 시 `/security-review` 지시 (세션당 1회)
- `/quality-review` 없이 `gh pr create`·`/pr` 실행 시 **차단**
- `/e2e`는 게이트 없음 — 사용자가 요청할 때만 실행

## 영구 금지

- `git add -A` / `git add .` (민감 파일 우회 위험)
- `--no-verify`, `--amend`, `--no-gpg-sign`
- `.env.example` 제외 `.env.*` 직접 수정
- 민감한 값(API 키 등)에 `NEXT_PUBLIC_` 접두사 (클라이언트 번들에 노출됨)
- OMC `ralph` / `ralplan` 스킬 추천 · 실행 (토큰 비용)
