---
description: rules 폴더 색인 (규칙 파일을 읽거나 추가할 때)
paths:
  - ".claude/rules/**"
---

# Rules

`paths`에 매칭되는 파일을 **읽을 때** 자동 주입되는 규칙 모음. 이 README는 어떤 규칙이 **언제 · 무엇을** 다루는지 보는 색인이다. (이 파일은 `paths`를 rules 폴더로 한정해, 세션마다 상시 주입되지 않게 했다.)

새 규칙 파일을 추가하면 아래 표에 한 줄을 반드시 추가한다. 새 파일을 처음 만들 때는 주입이 늦으므로 해당 규칙을 직접 Read한다([CLAUDE.md](../../CLAUDE.md) 「읽기 규칙」).

| 규칙                                   | 적용 대상(paths)                                                       | 다루는 것                                                                                                                                                                                                                                                                    | 평가 항목               |
| -------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| [code_style.md](code_style.md)         | `src/**/*.ts(x)`                                                       | 타입·네이밍·주석·함수 길이, `app → widgets → hooks → apis` 계층과 폴더 배치(의존성 금지는 ESLint가 강제), 컴포넌트 재사용, `next/image`                                                                                                                                      | 코드 품질 25%           |
| [tanstack_query.md](tanstack_query.md) | `src/hooks/**`, `src/apis/**`, `src/widgets/**` `.ts(x)`               | service 연결 구조, `QueryClient` 생성 방식과 전역 `retry` 기준, 쿼리 키 설계(Swagger 경로 기준), mutation 후 `invalidateQueries`/`setQueryData` 선택, `onMutate` 낙관적 갱신 사용 기준, 등록·삭제 시 연관(타 도메인 포함) 캐시 반영 기준, 캐시 시간(`QUERY_CACHE` 등급) 선택 기준, 중복 클릭 2중 방어(`disabled` + `isPending`)와 성공 후에도 잠금을 유지하는 기준 | 코드 품질 25% · API 15% |
| [testing_guide.md](testing_guide.md)   | 테스트·`e2e/`·vitest/playwright 설정                                   | Vitest·MSW·Playwright 작성 규칙(E2E 화면별 axe 검사 포함), `__tests__/` co-location, 핵심 흐름 우선순위, E2E 커버리지 기록·CI, Lighthouse 측정용 목                                                                                                                                                | 코드 품질 25%           |
| [accessibility.md](accessibility.md)   | `components`·`widgets`·`app` `.tsx`                                    | 시맨틱 마크업(페이지당 `h1` — 이동 안내가 읽음), `aria-label`·`alt`·폼 label, 키보드·포커스, 오버레이 처리(키보드 동선 E2E), PR마다 도는 자동 검사(jsx-a11y·Storybook axe·E2E axe, 색 대비는 E2E에서 알려진 조합만 허용), UI 스킬의 `a11y-reviewer` 호출                     | UI/UX 30%               |
| [mobile_first.md](mobile_first.md)     | `components`·`widgets` `.tsx`                                          | 터치 제스처(`touch-action`), hover 전용 UI 금지, `dvh`·safe-area, 화면 크기 대응(breakpoint 없이 `max-w-app` 한 열)                                                                                                                                                          | UI/UX 30%               |
| [async_states.md](async_states.md)     | `widgets` `.tsx`, `hooks`, `apis`                                      | 로딩·에러·빈 상태·성공 4상태 처리, 전역/화면별 에러 처리                                                                                                                                                                                                                     | API 15% · UI/UX 30%     |
| [performance.md](performance.md)       | `src/**/*.tsx`, `hooks`, `next.config.*`                               | 지연 로딩, 리렌더 최적화 기준, 캐싱, 측정→개선→기록 절차(화면 단위 작업은 `/perf` 스킬)                                                                                                                                                                                      | 성능 15%                |
| [security.md](security.md)             | `src/apis/**`, `.env*`                                                 | `.env` 취급, API 통신·인증 토큰 보안                                                                                                                                                                                                                                         | (필수 안전 규칙)        |
| [deploy.md](deploy.md)                 | `next.config.*`, `package.json`, `vercel.json`, `.github/workflows/**` | 배포 전 체크리스트, 빌드 주의, Lighthouse CI 측정 대상                                                                                                                                                                                                                                                | 협업·CI/CD 15%          |

규칙 외의 근거 문서: 디자인 → [docs/design.md](../../docs/design.md), 기술 결정 → [docs/decisions/](../../docs/decisions/README.md), 평가 기준 원문 → [docs/evaluation_criteria.md](../../docs/evaluation_criteria.md).
