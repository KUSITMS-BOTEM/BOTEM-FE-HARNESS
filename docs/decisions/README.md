# Decisions

되돌리기 어렵거나 나중에 다시 논쟁이 붙을 결정의 기록. 각 파일이 원본이고, 이 README가 유일한 색인이다.

**BOTEM-PLAN 기획 문서와의 경계 — 덮어쓰면 되는 건 BOTEM-PLAN의 `PL/docs`, 덮어쓰면 정보가 사라지는 건 여기.**
BOTEM-PLAN의 기획 문서는 _현재 상태_(도메인 모델·데이터 모델·페이지 사양)만 최신으로 유지하고 과거는 지운다. 여기는 *과거의 분기점*이라 지우지 않는다.

## 기록 대상

- 디렉터리 구조 · 레이어 경계 · 파일 배치 기준을 정하거나 바꿀 때
- 반복 패턴(API client, 상태 관리, form 처리, 테스트 전략)을 확정할 때
- 라이브러리를 도입하거나 기존 선택을 교체할 때
- 기존 규칙의 예외를 허용할 때
- 트레이드오프가 있어 나중에 다시 논쟁날 가능성이 높을 때

## 기록하지 않는 것

- **기술 스택 명부** — 논쟁 없이 정해진 항목은 [CLAUDE.md](../../CLAUDE.md)의 표에 한 줄로 남긴다. 여기 쪼개 넣으면 색인이 노이즈가 된다
- 단순 버그 수정 · 오타 · 포맷 변경
- 기존 규칙을 그대로 따르는 구현
- 한 번 쓰고 끝나는 페이지 내부 구현 세부사항

**비어 있는 게 정상 상태다.** 표에 없다는 건 아직 논쟁이 없었다는 뜻이다.

## 결정 — 다시 논쟁날 수 있는 것

| 다시 나올 질문                                                                                                          | 기록                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 리뷰 스킬(`/test`·`/security-review`·`/quality-review`) 자동 실행을 GitHub Actions로 옮기면 안 되나                     | [review_skill_automation.md](review_skill_automation.md)                               |
| 시드풀 필터·선택 블록을 URL 대신 Zustand로 / 포지셔닝 선택 블록은 왜 URL에 없나                                         | [seed_pool_state_url_vs_zustand.md](seed_pool_state_url_vs_zustand.md)                 |
| 시드풀 블록 배치를 백엔드 좌표나 고정 프리셋으로 하면 안 되나 / 그리디 패킹 말고 다른 방식은                            | [seed_pool_layout_algorithm.md](seed_pool_layout_algorithm.md)                         |
| 사업부 뷰를 다중 선택으로 / 배치 y가중치(2.5)를 다르게 하면 안 되나                                                     | [seed_pool_business_view.md](seed_pool_business_view.md)                               |
| 사업부 하위 품목 필터를 유지하면 안 되나                                                                                | [seed_pool_business_view_no_item_filter.md](seed_pool_business_view_no_item_filter.md) |
| 블록 색을 LG 연관성(미래/혁신/안정/확장) 대신 사업부로 정하면 안 되나 / 연관성 필터를 되살리면 안 되나                  | [seed_pool_color_by_business_division.md](seed_pool_color_by_business_division.md)     |
| 서버와 무관한 UI 훅(pan/zoom 등)을 위젯 폴더나 utils에 두면 안 되나                                                     | [ui_hooks_location.md](ui_hooks_location.md)                                           |
| API 응답 타입 이름을 프론트 도메인 명칭(Seed 등)으로 쓰면 안 되나                                                       | [api_type_naming_backend_domain.md](api_type_naming_backend_domain.md)                 |
| 접근성(키보드·스크린리더)을 지금 구현 범위에 넣지 않아도 되나                                                           | [mvp_accessibility_scope.md](mvp_accessibility_scope.md)                               |
| 인증 토큰을 localStorage/sessionStorage 대신 쿠키로, httpOnly 대신 non-httpOnly 평문으로 / Next 서버가 BFF로 토큰을 전부 커스터디하면 안 되나 | [auth_token_storage_dual.md](auth_token_storage_dual.md)                               |
| vercel.json CSP connect-src를 지금 백엔드 origin으로 좁히면 안 되나                                                     | [vercel_csp_connect_src_deferred.md](vercel_csp_connect_src_deferred.md)               |
| 하네스를 submodule+symlink 말고 더 단순한 방식(복사 스크립트 등)으로 공유하면 안 되나                                   | [harness_submodule_symlink.md](harness_submodule_symlink.md)                           |
| 디자인 토큰을 Tailwind v3 config(sd-tailwindcss-transformer) 방식으로 바꾸면 안 되나                                    | [design_token_sync_pipeline.md](design_token_sync_pipeline.md)                         |
| Storybook 디자인 리뷰 공유를 Notion 수동 업데이트나 PR 알림으로, URL을 branch-name 오버라이드로 완전히 고정하면 안 되나 | [design_review_discord_notify.md](design_review_discord_notify.md)                     |
| SVG를 `?react`로 import하는 아이콘 파이프라인, Next.js라 svgr 설정 없이도 되는 거 아닌가                                | [svg_icon_pipeline_turbopack_vite.md](svg_icon_pipeline_turbopack_vite.md)             |
| server.ts(서버 컴포넌트)에서 인증된 GET을 지원하면 안 되나                                                              | [server_component_auth_scope.md](server_component_auth_scope.md)                       |
| 로컬 개발에서 운영 API를 바로 호출하면 안 되나 / 인증에 BFF까지 필요한가                                                | [auth_bff_local_dev.md](auth_bff_local_dev.md)                                         |
| 카카오 로그인 콜백 OAuth state(CSRF) 검증을 FE만으로 지금 구현하면 안 되나                                             | [kakao_oauth_state_client_side.md](kakao_oauth_state_client_side.md)                   |
| sessionStorage/localStorage 헬퍼를 utils 밖(전용 storage 폴더 등)으로 빼면 안 되나                                     | [utils_storage_helper_exception.md](utils_storage_helper_exception.md)                 |
| API 클라이언트를 orval 자동 생성 대신 ky 수동 작성으로 유지하면 안 되나                                                | [orval_adoption_rejected.md](orval_adoption_rejected.md)                               |
| page.tsx에 로직을 그대로 두거나 helpers.ts로만 분리하면 안 되나 / Container까지 꼭 둬야 하나                          | [page_tsx_container_pattern.md](page_tsx_container_pattern.md)                         |
| 위젯을 도메인별 src/widgets에 그대로 두면 안 되나                                                                      | [widgets_folder_removed.md](widgets_folder_removed.md)                                 |
| API mock을 전부 src/mocks/handlers.ts 한 파일에 모아두면 안 되나                                                       | [api_mock_handlers_domain_split.md](api_mock_handlers_domain_split.md)                 |
| 앱 전역 설정(lib)과 Provider 래퍼(providers)를 분리된 폴더로 유지하면 안 되나                                         | [lib_providers_folder_merge.md](lib_providers_folder_merge.md)                         |

## 폐기 — 뒤집혔거나 무효가 된 결정

이력 보존용. 작업 중에는 읽지 않는다.

| 기록 | 무효 사유 |
| ---- | --------- |
| [kakao_oauth_state_deferred.md](kakao_oauth_state_deferred.md) | "FE가 state를 카카오 인가 요청에 실어 보낼 방법이 없다"는 전제가 틀림 — FE가 `loginUri`로 이동하는 코드를 쥐고 있어 쿼리를 덧붙일 수 있었음. [kakao_oauth_state_client_side.md](kakao_oauth_state_client_side.md)로 대체 |
| [orval_auth_dedup_deferred.md](orval_auth_dedup_deferred.md) | orval 도입 자체가 [orval_adoption_rejected.md](orval_adoption_rejected.md)로 철회돼 전제가 사라짐 |

## 새 기록 추가

1. [template.md](template.md)를 복사해 `docs/decisions/{snake_case_topic}.md` 생성. **번호를 붙이지 않는다** — 파일 경로가 곧 안정 ID다
2. **위 「결정」 표에 한 줄 추가** — 이 단계를 빠뜨리면 기록이 없는 것과 같다
3. 앞으로 **항상 지켜야 하는 결론**이면 `.claude/rules/`의 해당 파일에도 1~2줄로 압축해 함께 추가. 여기에는 *왜*만 남긴다

「결정」 표의 문장은 파일 제목이 아니라 **다시 튀어나올 질문**으로 쓴다. 작업 도중 그 생각이 떠올랐을 때 매칭돼야 하기 때문이다.
예: `상태관리 라이브러리 선택`(X) → `전역 상태를 Zustand 말고 Context로 하면 안 되나`(O)

결정이 뒤집히면 기존 파일을 고치지 말고 **새 파일을 만든 뒤 기존 행을 「폐기」 표로 옮긴다.**
