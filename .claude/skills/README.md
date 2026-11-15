# Skills

`/스킬명`으로 호출하는 작업 절차 모음. 각 폴더의 `SKILL.md`가 원본이고, 이 README는 **언제 · 무엇을 하는지** 훑어보는 색인이다. 세부 절차는 해당 `SKILL.md`를 읽는다.

새 스킬을 추가하면 아래 표에 한 줄을 반드시 추가한다.

## 코드 작성

| 스킬 | 언제 쓰나 | 하는 일 |
| ---- | --------- | ------- |
| [figma-to-component](figma-to-component/SKILL.md) | Figma 디자인/스크린샷을 컴포넌트로 만들 때 | 토큰·아이콘 파이프라인·배치 규칙에 맞는 React 컴포넌트 구현. **매핑표를 사용자가 승인한 뒤에만** 구현 |
| [figma-to-page](figma-to-page/SKILL.md) | Figma 페이지 링크 하나를 페이지로 만들 때 | 섹션 조합과 모션 구현. 모션 유무는 Figma MCP로 자동 판별, 디바이스 프레임 장식(StatusBar 등)은 무시. 승인 후 구현 |
| [api-connect](api-connect/SKILL.md) | 백엔드 API를 화면에 연결할 때 | 백엔드 레포에서 스펙을 조회해 `{domain}Service.ts`·`useQuery/useMutation` 훅·MSW mock·타입을 만들고 컴포넌트에 연결. 로딩·에러·빈 상태는 [async_states.md](../rules/async_states.md) 기준 |
| [skeleton](skeleton/SKILL.md) | 로딩 중 UI가 필요할 때 | 대상 컴포넌트의 shimmer 스켈레톤을 같은 폴더 `skeleton/`에 만들고 `isLoading` 분기를 추가 (MSW 지연 처리는 제외) |

## 테스트 · 리뷰

| 스킬 | 언제 쓰나 | 하는 일 |
| ---- | --------- | ------- |
| [test](test/SKILL.md) | `components`·`widgets`·`hooks`·`utils` 파일을 만들거나 고친 직후 | 테스트 케이스를 먼저 제안 → 승인 후 Vitest 단위 테스트 작성. 대응 테스트가 없으면 훅이 턴 종료 시 호출을 지시 |
| [e2e](e2e/SKILL.md) | 로그인·결제 같은 핵심 흐름의 E2E를 쓸 때 | Playwright 스펙 작성 가이드(`page.route` 모킹 등). 게이트 없음 — **사용자가 요청할 때만** |
| [quality-review](quality-review/SKILL.md) | **PR 작성 직전(필수)** | `dev` 대비 변경분을 `code-reviewer`에 위임해 위험도별(높음/중간/낮음) 보고. 집중 포인트 우선, 접근성·비동기 3상태·성능도 점검. 수정은 사용자 확인 후. 없이 `/pr`·`gh pr create` 하면 훅이 차단 |
| [security-review](security-review/SKILL.md) | `src/apis/`·인증·`.env` 수정 후 | OWASP 기준 읽기 전용 보안 감사 리포트 출력. 해당 변경 시 훅이 턴 종료 때 호출을 지시 |
| [coderabbit-review](coderabbit-review/SKILL.md) | PR에 CodeRabbit 리뷰가 달렸을 때 | 미해결 코멘트를 가져와 현재 코드로 검증한 뒤 반영/보류를 정리 |

## Git · 협업

| 스킬 | 언제 쓰나 | 하는 일 |
| ---- | --------- | ------- |
| [issue](issue/SKILL.md) | 작업을 이슈로 만들 때 | 이슈 양식 초안(제목+본문)만 출력. 생성은 사용자가 직접 |
| [commit](commit/SKILL.md) | 커밋할 때 | 한국어 양식 커밋 메시지를 만들고 yes/no 확인 후 실행. 가장 먼저 `harness-sync`를 호출 |
| [pr](pr/SKILL.md) | PR을 올릴 때 | 브랜치 커밋으로 PR 양식 초안(제목+본문)만 출력. 생성은 사용자가 직접 |
| [harness-sync](harness-sync/SKILL.md) | `.harness` 서브모듈에 커밋 안 된 변경이 있을 때 | 하네스 레포에 먼저 커밋+push. `/commit`이 자동 호출하며 단독 호출도 가능. 하네스를 쓰는 모든 레포가 공유하므로 BOTEM-FE 전용 로직 금지 |

## 기록 · 인계

| 스킬 | 언제 쓰나 | 하는 일 |
| ---- | --------- | ------- |
| [learnings](learnings/SKILL.md) | 새 패턴·주의점·까다로운 오류를 알게 됐을 때 | `docs/learnings/`에 기록 + README 색인 갱신, 필요하면 rules에도 압축 추가 |
| [branchlog](branchlog/SKILL.md) | PR 전후 | 브랜치 작업 내용을 work-log md로 정리해 BOTEM-PLAN `FE/branch-log/`에 기록·push |
| [sessionlog](sessionlog/SKILL.md) | 자동 업로드가 실패했을 때만 | 세션 로그 md를 BOTEM-PLAN에 수동 재업로드(Windows 폴백 포함) |
| [handoff](handoff/SKILL.md) | 다음 세션에 이어갈 때 | 현재 세션 맥락을 `HANDOFF.md`로 정리하고 확인 후 저장 |
| [wiki](wiki/SKILL.md) | 세션을 넘는 지식 베이스가 필요할 때 | LLM Wiki — 세션 간에 쌓이는 markdown 지식 베이스 |

## 훅이 자동으로 호출을 지시하는 스킬

차단·지시 메시지를 받으면 우회하지 말고 해당 스킬을 실행한다 (자세한 조건은 [CLAUDE.md](../../CLAUDE.md) 「자동 리뷰 게이트」).

| 조건 | 스킬 |
| ---- | ---- |
| `src/components/`·`widgets/`·`hooks/`·`utils/` 변경에 테스트가 없음 | `/test` |
| `src/apis/`·인증·`.env` 변경 | `/security-review` |
| `/quality-review` 없이 `/pr`·`gh pr create` | **차단** → `/quality-review` |
