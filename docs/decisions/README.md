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
- 큐시즘 평가가 「기술 스택·상태 관리·폴더 구조 선택의 타당한 근거」를 본다([evaluation_criteria.md](../evaluation_criteria.md)). 논쟁 소지가 있는 선택은 근거를 여기에 남긴다

## 기록하지 않는 것

- **기술 스택 명부** — 논쟁 없이 정해진 항목은 [CLAUDE.md](../../CLAUDE.md)의 표에 한 줄로 남긴다. 여기 쪼개 넣으면 색인이 노이즈가 된다
- 단순 버그 수정 · 오타 · 포맷 변경
- 기존 규칙을 그대로 따르는 구현
- 한 번 쓰고 끝나는 페이지 내부 구현 세부사항

**비어 있는 게 정상 상태다.** 표에 없다는 건 아직 논쟁이 없었다는 뜻이다.

## 결정 — 다시 논쟁날 수 있는 것

| 다시 나올 질문                                                                                                                                                                                                     | 기록                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| 인증 토큰을 localStorage/sessionStorage 대신 쿠키로, httpOnly 대신 non-httpOnly 평문으로 / Next 서버가 BFF로 토큰을 전부 커스터디하면 안 되나                                                                      | [auth_token_storage_dual.md](auth_token_storage_dual.md)                                     |
| 하네스를 submodule+symlink 말고 더 단순한 방식(복사 스크립트 등)으로 공유하면 안 되나                                                                                                                              | [harness_submodule_symlink.md](harness_submodule_symlink.md)                                 |
| 디자인 토큰을 Tailwind v3 config(sd-tailwindcss-transformer) 방식으로 바꾸면 안 되나                                                                                                                               | [design_token_sync_pipeline.md](design_token_sync_pipeline.md)                               |
| Storybook 디자인 리뷰 공유를 Notion 수동 업데이트나 PR 알림으로, URL을 branch-name 오버라이드로 완전히 고정하면 안 되나                                                                                            | [design_review_discord_notify.md](design_review_discord_notify.md)                           |
| SVG를 `?react`로 import하는 아이콘 파이프라인, Next.js라 svgr 설정 없이도 되는 거 아닌가                                                                                                                           | [svg_icon_pipeline_turbopack_vite.md](svg_icon_pipeline_turbopack_vite.md)                   |
| server.ts(서버 컴포넌트)에서 인증된 GET을 지원하면 안 되나                                                                                                                                                         | [server_component_auth_scope.md](server_component_auth_scope.md)                             |
| 로컬 개발에서 운영 API를 바로 호출하면 안 되나 / 인증에 BFF까지 필요한가                                                                                                                                           | [auth_bff_local_dev.md](auth_bff_local_dev.md)                                               |
| 카카오 로그인 콜백 OAuth state(CSRF) 검증을 FE만으로 지금 구현하면 안 되나                                                                                                                                         | [kakao_oauth_state_client_side.md](kakao_oauth_state_client_side.md)                         |
| sessionStorage/localStorage 헬퍼를 utils 밖(전용 storage 폴더 등)으로 빼면 안 되나                                                                                                                                 | [utils_storage_helper_exception.md](utils_storage_helper_exception.md)                       |
| API 클라이언트를 orval 자동 생성 대신 ky 수동 작성으로 유지하면 안 되나                                                                                                                                            | [orval_adoption_rejected.md](orval_adoption_rejected.md)                                     |
| page.tsx 로직의 widgets Container 분리·utils 도메인 폴더·mock 위치·lib·providers 통합을 왜 한꺼번에 바꿨나                                                                                                         | [folder_structure_refactoring.md](folder_structure_refactoring.md)                           |
| 에러 코드별 노출 메시지·처리 방식(Dialog/Toast/인라인)을 왜 전부 Dialog로 통일했나 / AUTH_001~003은 왜 매핑에서 빠졌나                                                                                             | [global_error_message_mapping.md](global_error_message_mapping.md)                           |
| 롤링페이퍼 편지지를 회전이 멈춘 뒤 일정 시간이 지나면 자동으로 확대하면 안 되나 / 확대는 왜 탭할 때만 되나                                                                                                         | [rolling_paper_expand_on_tap_only.md](rolling_paper_expand_on_tap_only.md)                   |
| 보태기 완료 페이지를 Figma 12.2초 모션 그대로(반복 재생·문구 팝·컨페티 뒤집힘) 구현하면 안 되나 / 노란 컨페티는 왜 토큰이 아닌가                                                                                   | [funding_complete_motion_scope.md](funding_complete_motion_scope.md)                         |
| 비회원 `/share/[fundingId]`와 개설자·서프라이즈 상세가 거의 같은데, 경로를 케이스마다 만들까 / 전부 `/share`에서 분기하면 안 되나                                                                                  | [funding_detail_route_split.md](funding_detail_route_split.md)                               |
| 서프라이즈 대상자 잠금을 localStorage 힌트로 비로그인까지 확장하면 안 되나 / 비로그인 대상자는 왜 못 막나                                                                                                          | [surprise_recipient_lock_logged_in_only.md](surprise_recipient_lock_logged_in_only.md)       |
| 공유 화면 하단 버튼(내 보탬 확인·보태러 가기)을 서버 에러 응답(중복·조회 실패)으로 분기하면 안 되나 / 회원은 왜 `GET /me`로, 비회원은 왜 입력 시트 인라인 에러로 처리하나                                          | [contribution_cta_gating_by_server_state.md](contribution_cta_gating_by_server_state.md)     |
| 공유 링크·참여자 API를 숫자 ID 그대로 두면 안 되나 / 개설자 API까지 `shareKey`로 통일하면 안 되나 / 구 숫자 ID 링크는 왜 막나                                                                                      | [share_key_and_api_path_split.md](share_key_and_api_path_split.md)                           |
| 마감된 펀딩 목록의 받은 서프라이즈·참여한 펀딩 행도 상세(`funding/[fundingId]`)나 share로 보내면 안 되나 / 개설한 서프라이즈 마감 상세는 왜 ProfileBox를 남기고 롤링페이퍼 버튼을 안 띄우나                        | [closed_funding_navigation_by_relationship.md](closed_funding_navigation_by_relationship.md) |
| 받은 서프라이즈 상세를 `/funding/[fundingId]`에서 역할로 분기하면 안 되나 / 왜 `/surprised/[fundingId]`를 따로 두고 열기 API는 홈 카드에서만 부르나                                                                | [received_surprise_detail_route.md](received_surprise_detail_route.md)                       |
| 정상 흐름인 409(예: 결과 조회 FUNDING_005)가 전역 에러 다이얼로그로 뜰 때 훅에서 막으면 안 되나 / 왜 호출부 quiet 인자로 처리하나                                                                                  | [expected_409_quiet_per_call_site.md](expected_409_quiet_per_call_site.md)                   |
| 선물을 정한 뒤 결과 화면에서 "다른 선물 고르기"는 왜 숨기나 / 주최자 송금은 왜 "송금하기"가 아니라 "완료하기"에서 선물 준비를 완료하나 | [surprise_gift_flow_without_verification.md](surprise_gift_flow_without_verification.md)     |
| 서프라이즈도 선물 인증 결과(`/share/{shareKey}/gift`)를 친구에게 보여줘도 되나 / 인증 결과 주소에서 서프라이즈를 왜 인증 전에만 공유 화면으로 돌려보내나 (기존 "서프라이즈는 인증하지 않는다"를 대체) | [surprise_gift_proof_share_link.md](surprise_gift_proof_share_link.md) |
| 선물 도착 인증을 카톡에서 그냥 돌아왔는데 Android에서는 왜 완료 화면이 뜨나 / 카카오 SDK·공유 웹훅으로 실제 전송 여부를 판정하면 안 되나 / 링크 복사도 완료로 치면 안 되나                                         | [gift_verify_share_completion_by_web_share.md](gift_verify_share_completion_by_web_share.md) |
| 보태기 송금 안내에서 이전을 누르면 직전 시트(편지·금액)로 돌아가게 하면 안 되나 / 금액 시트에서 다음을 누를 때 왜 "이 금액으로 확정할까요?"를 묻나                                                                 | [contribution_no_back_after_submit.md](contribution_no_back_after_submit.md)                 |
| 펀딩 상세 달성률을 WebSocket/SSE 대신 폴링으로 갱신해도 되나 / 폴링 실패를 폴링 요청만 골라 조용히 넘기면 안 되나 / 값이 있으면 모든 에러를 삼키면 안 되나                                                         | [funding_progress_polling.md](funding_progress_polling.md)                                   |
| 쿼리 캐시 시간(staleTime/gcTime)을 왜 전역 기본값 없이 3등급 상수로 나눠 쿼리마다 정했나 / 위시·친구를 5분으로 두면 안 되나 | [query_cache_policy.md](query_cache_policy.md) |
| 선물 인증 안내를 홈 카드 대신 배너·바텀시트로 띄우면 안 되나 / 인증 대기 카드를 인증 대상 API로 그리면 안 되나 / 구매 확인 모달에서 ESC가 왜 '아니오'가 아닌가                                                     | [gift_verification_home_card.md](gift_verification_home_card.md)                             |
| production 빌드에서 MSW를 켜면 안 되지 않나 / 로그인 뒤 페이지 Lighthouse를 실서버나 Playwright로 재면 안 되나 / MSW 빌드 점수를 실제 성능으로 봐도 되나                                                           | [lighthouse_msw_production_build.md](lighthouse_msw_production_build.md)                     |
| React 렌더 측정 도구를 왜 webpack 진입점이 아니라 instrumentation-client에서 등록하나 / 운영 번들에 들어가지 않나                                                                                                  | [react_devtools_mcp_instrumentation_client.md](react_devtools_mcp_instrumentation_client.md) |
| 로컬 Lighthouse와 CI 점수가 왜 다른가 / CI를 돌릴 때마다 점수가 왜 달라지나 / CI CPU 감속 배율을 고정하면 안 되나 | [lighthouse_ci_cpu_calibration_per_run.md](lighthouse_ci_cpu_calibration_per_run.md) |
| 평가 기준에 반응형이 있는데 태블릿·PC breakpoint 레이아웃을 만들어야 하지 않나 / 넓은 화면에서 앱을 왜 440px 한 열로 가두나                                                                                        | [mobile_web_only_layout.md](mobile_web_only_layout.md)                                       |
| 상품 이미지를 다시 Next 이미지 최적화로 받으면 안 되나 / 왜 원복했나(2026-12-02) / Vercel 무료 한도는 괜찮나                                                                                                       | [product_image_optimization.md](product_image_optimization.md)                               |
| 서버 컴포넌트 요청 목을 핸들러 두 벌이나 page.route로 하면 안 되나 / E2E에서 공유 페이지 첫 렌더는 어떻게 목으로 받나 / 서버 목은 왜 localStorage·쿠키 기반 목 상태를 못 보나 | [server_component_msw_node.md](server_component_msw_node.md) |
| 접근성 자동 검사에서 색 대비는 왜 끄나(E2E는 왜 알려진 조합만 허용하나) / 주 버튼 대비가 AA 미달인데 그냥 두나 / 확대 제한을 풀면 이름 입력칸이 iOS에서 확대되는데 왜 16px로 안 키우나                             | [a11y_color_contrast_excluded.md](a11y_color_contrast_excluded.md)                           |

## 폐기 — 뒤집혔거나 무효가 된 결정

이력 보존용. 작업 중에는 읽지 않는다.

| 기록                                                                                               | 무효 사유                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [kakao_oauth_state_deferred.md](kakao_oauth_state_deferred.md)                                     | "FE가 state를 카카오 인가 요청에 실어 보낼 방법이 없다"는 전제가 틀림 — FE가 `loginUri`로 이동하는 코드를 쥐고 있어 쿼리를 덧붙일 수 있었음. [kakao_oauth_state_client_side.md](kakao_oauth_state_client_side.md)로 대체 |
| [orval_auth_dedup_deferred.md](orval_auth_dedup_deferred.md)                                       | orval 도입 자체가 [orval_adoption_rejected.md](orval_adoption_rejected.md)로 철회돼 전제가 사라짐                                                                                                                        |
| [gift_verification_banner_session_and_refetch.md](gift_verification_banner_session_and_refetch.md) | 배너(카드형·고정형)·바텀시트가 홈 인증 대기 카드로 대체돼 배너 형태·세션 기록 결정이 무효. 인증 완료 시 목록을 오래됨 표시만 하는 부분은 [gift_verification_home_card.md](gift_verification_home_card.md)에서 유지       |
| [lighthouse_ci_cpu_throttling_local_match.md](lighthouse_ci_cpu_throttling_local_match.md) | 러너 CPU 지표가 1250이라는 전제가 맞지 않고(실제 2,404~4,449) 실행마다 달라 고정 1.1배가 무효. [lighthouse_ci_cpu_calibration_per_run.md](lighthouse_ci_cpu_calibration_per_run.md)로 대체 |

## 새 기록 추가

1. [template.md](template.md)를 복사해 `docs/decisions/{snake_case_topic}.md` 생성. **번호를 붙이지 않는다** — 파일 경로가 곧 안정 ID다
2. **위 「결정」 표에 한 줄 추가** — 이 단계를 빠뜨리면 기록이 없는 것과 같다
3. 앞으로 **항상 지켜야 하는 결론**이면 `.claude/rules/`의 해당 파일에도 1~2줄로 압축해 함께 추가. 여기에는 *왜*만 남긴다

「결정」 표의 문장은 파일 제목이 아니라 **다시 튀어나올 질문**으로 쓴다. 작업 도중 그 생각이 떠올랐을 때 매칭돼야 하기 때문이다.
예: `상태관리 라이브러리 선택`(X) → `전역 상태를 Zustand 말고 Context로 하면 안 되나`(O)

결정이 뒤집히면 기존 파일을 고치지 말고 **새 파일을 만든 뒤 기존 행을 「폐기」 표로 옮긴다.**
