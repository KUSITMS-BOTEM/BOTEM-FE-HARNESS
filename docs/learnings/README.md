# Learnings

디버깅·조사 과정에서 밝혀진 원인과 결론의 기록. 각 파일이 원본이고, 이 README가 유일한 색인이다.

**디버깅 전에 아래 「증상」 표를 먼저 훑는다.** 걸리는 항목이 있으면 그 파일만 읽고, 없으면 새로 조사한다 — 표에 없다는 건 아직 아무도 겪지 않은 문제라는 뜻이다.

## 증상 — 다시 마주칠 수 있는 문제

| 증상                                                                                                                           | 기록                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| 폴더 하나를 지우려다 그 안의 형제 파일까지 전부 사라짐                                                                         | [github_folder_recursive_delete.md](github_folder_recursive_delete.md)                                       |
| 파일을 되돌렸는데 HEAD가 아니라 예전에 스테이징한 내용으로 복원됨                                                              | [powershell_utf8_file_edit.md](powershell_utf8_file_edit.md) — 「git checkout 복원 범위」 항목만 해당        |
| 메인 페이지에서 뒤로가기 시 스피너가 고착되고 화면이 안 그려짐                                                                 | [backnav_spinner_dev_hydration.md](backnav_spinner_dev_hydration.md) — Next.js 16 dev 모드 전용 회귀         |
| 세션이 길어진 뒤 AskUserQuestion 객관식에 넣은 긴 한글 문구가 다른 음절로 깨짐                                                 | [askuserquestion_long_korean_corruption.md](askuserquestion_long_korean_corruption.md)                       |
| Figma get_design_context가 variant 많은(100개↑) 컴포넌트 시트의 개별 노드에서 재시도해도 계속 unexpected error로 실패함        | [figma_get_design_context_variant_sheet_failure.md](figma_get_design_context_variant_sheet_failure.md)       |
| 로딩 중 버튼을 `disabled`로 막았는데도 빠른 더블클릭·성공 직후 재클릭으로 mutation 요청이 두 번 나감                           | [mutation_button_double_submit.md](mutation_button_double_submit.md)                                         |
| 외부 이미지 URL이 든 목록이 스켈레톤 다음 순간 `error.tsx`로 이동함 (API는 정상 응답)                                          | [next_image_unconfigured_host_error.md](next_image_unconfigured_host_error.md)                               |
| 홈 캐러셀 첫 카드의 무한 루프 모션이 처음 진입할 때만 멈춰 있고, 탭하거나 다음 카드로 넘긴 뒤에는 돈다                         | [animate_presence_initial_false_blocks_child_loops.md](animate_presence_initial_false_blocks_child_loops.md) |
| 하단 고정 버튼(BottomCTA)·시트를 motion으로 감싸 등장 모션을 주면 화면 하단이 아닌 엉뚱한 위치에 붙는다                        | [fixed_element_inside_transform_ancestor.md](fixed_element_inside_transform_ancestor.md)                     |
| 시트(`<dialog>`) 안에서 파일 선택창을 열었다가 파일 없이 취소하면 시트 전체가 닫힘                                             | [dialog_file_input_cancel_bubbles.md](dialog_file_input_cancel_bubbles.md)                                   |
| 데스크탑 Safari에서 한글을 입력한 채 버튼을 누르면 첫 클릭은 무반응이고 두 번째 클릭에서야 동작함                              | [safari_ime_first_click_swallowed.md](safari_ime_first_click_swallowed.md)                                   |
| 로컬 MSW에서 공유 링크(`/share/...`)를 주소창에 붙여넣으면 결과·상세 화면 대신 `/home`(비로그인은 `/`)으로 튕김                | [msw_share_link_redirects_home.md](msw_share_link_redirects_home.md)                                         |
| 카카오톡·네이버 등 인앱 브라우저에서 녹음(마이크) 버튼을 눌러도 권한 팝업이 안 뜨고 아무 반응이 없음                           | [inapp_browser_mic_permission_popup_missing.md](inapp_browser_mic_permission_popup_missing.md)               |
| 임시 폴더에서 돌리려던 빌드가 레포 루트에서 실행돼 `.next/`가 덮이고, 떠 있던 `next start`의 JS가 404                          | [build_ran_in_repo_root_after_failed_cd.md](build_ran_in_repo_root_after_failed_cd.md)                       |
| Playwright WebKit에서 `document.fonts.ready`를 기다리는 `page.evaluate`가 끝나지 않음                                          | [webkit_document_fonts_ready_pending.md](webkit_document_fonts_ready_pending.md)                             |
| VoiceOver를 켜고 페이지를 이동해도(송금 완료 화면 포함) 아무것도 읽지 않음                                                     | [route_change_not_announced_same_title.md](route_change_not_announced_same_title.md)                         |
| 날짜 휠·캐러셀처럼 transform으로 움직이는 요소에 Tab으로 포커스하면 내용이 위로 밀려 선택 위치가 어긋남 (jsdom에선 재현 안 됨) | [focus_scrolls_overflow_hidden_container.md](focus_scrolls_overflow_hidden_container.md)                     |

## 패턴 — 구현·설계 시 참고

| 주제                                                                                                                                                                                     | 기록                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 스킬에서 에이전트를 단계마다 호출해 토큰이 두 배 이상 드는 구조                                                                                                                          | [skill_agent_call_optimization.md](skill_agent_call_optimization.md)                     |
| `@modal` parallel routes 슬롯이 미매칭 라우트에서 이전 상태를 유지할 때 catch-all로 닫기                                                                                                 | [modal_slot_catchall_route.md](modal_slot_catchall_route.md)                             |
| 외부 API를 Route Handler로 프록시 + 연관 엔드포인트 공유 레이트리밋                                                                                                                      | [places_proxy_ratelimit_pattern.md](places_proxy_ratelimit_pattern.md)                   |
| 여러 비동기 출처(재조회·타이머 등)가 겹쳐 정해지는 완료 상태를 부모 콜백으로 알릴 때 effect + `useEffectEvent`                                                                           | [effect_parent_callback_use_effect_event.md](effect_parent_callback_use_effect_event.md) |
| 시트 위에 띄운 페이지에서 뒤로 오면 시트가 닫혀 있거나, 복원 후 시트가 다시 슬라이드해 "두 번 닫히는" 것처럼 보일 때 — URL 쿼리 복원 + 등장 애니메이션 끄기                              | [sheet_state_restore_via_url_query.md](sheet_state_restore_via_url_query.md)             |
| 연출 끝에 화면을 이동할 때 다음 화면의 로딩 상태 없애기 — 이동 전 prefetchQuery + 공유 queryOptions·staleTime, 연출 없는 경로의 연타 잠금                                                | [prefetch_before_navigation_no_loading.md](prefetch_before_navigation_no_loading.md)     |
| 파일 미리보기 objectURL을 effect 안 setState(eslint-disable) 없이 만들기 — `useMemo` 생성 + img `onLoad`/`onError`에서 해제 (effect cleanup에서 해제하면 StrictMode에서 미리보기가 깨짐) | [object_url_preview_revoke_on_load.md](object_url_preview_revoke_on_load.md)             |
| API 응답을 기다린 뒤 외부 링크를 새 탭으로 열어야 할 때 — 클릭 즉시 빈 탭을 열고 응답 후 이동, 새 탭이 막히면 지금 탭에서 이동 (`openPendingTab`)                                        | [open_tab_after_async_popup_blocked.md](open_tab_after_async_popup_blocked.md)           |
| 리렌더·느린 상호작용을 Claude에게 측정시키는 법(Chrome DevTools MCP 설정·부탁 예시·결과 보는 곳)                                                                                         | [react_render_measurement_mcp_usage.md](react_render_measurement_mcp_usage.md)           |
| DOM을 이미지로 저장하는 코드의 글꼴을 바꿀 때 — `local()` 제거 후 픽셀 비교와 대조군                                                                                                     | [captured_image_font_verification.md](captured_image_font_verification.md)               |
| 마감 시각이 지나면 화면을 저절로 마감 상태로 바꾸기 — `refetchInterval` 함수 + `getDeadlineRefetchInterval`(서울 시각 해석·타이머 상한), 폴링과는 `shorterRefetchInterval`로 합치기      | [deadline_refetch_interval.md](deadline_refetch_interval.md)                             |

## 보관 — 이 프로젝트에 해당 없음

이력 보존용. 디버깅 중에는 읽지 않는다.

| 기록                                     | 무효 사유                                                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| powershell_utf8_file_edit.md             | BOM 부분은 PowerShell 전용. git 복원 항목만 위 「증상」 표에서 유효                                                                              |
| vitest_emfile_phosphor_icons.md          | 원문에서 이미 Windows 로컬 한정으로 판정 + phosphor-icons 스택 교체                                                                              |
| powershell_heredoc_git_commit.md         | POSIX 셸에서 PowerShell here-string을 쓸 일이 없어 재현 불가. 올바른 heredoc 패턴은 `/commit` 스킬 7단계에 있음                                  |
| powershell_hook_stdin_utf8_corruption.md | 훅이 전부 Node `.mjs`로 교체됨 (`readFileSync(0, "utf8")`로 이미 UTF-8 명시)                                                                     |
| tsc_root_tsconfig_solution_file_noop.md  | Vite React-TS 템플릿의 `tsconfig.app.json`/`tsconfig.node.json` 분리 구조 전용 — 이 프로젝트는 단일 `tsconfig.json`(Next.js 기본)이라 재현 안 됨 |
| svgr_currentcolor_icon_pipeline.md       | `vite-plugin-svgr` 전용 — 현재 Next.js 프로젝트엔 아이콘 파이프라인 미도입                                                                       |

## 새 기록 추가

`/learnings` 스킬이 처리한다. 수동으로 쓸 때도 규칙은 같다.

1. `docs/learnings/{snake_case_topic}.md` 생성. **파일명에 날짜를 넣지 않는다** — 날짜는 파일 상단 `> 작성일:` 줄에 적는다
2. **위 표 중 하나에 한 줄 추가** — 이 단계를 빠뜨리면 기록이 없는 것과 같다
3. 자동 주입되는 룰로 승격할 내용(코딩 스타일·테스트·보안·배포)이면 `.claude/rules/`의 해당 파일에도 1~2줄로 압축해 함께 추가

「증상」 표의 문장은 파일 제목이 아니라 **겪게 될 현상**으로 쓴다. 원인을 모르는 상태에서 매칭돼야 하기 때문이다.

같은 주제를 다시 겪으면 파일이 이미 있다는 뜻이므로, 새로 만들지 말고 **기존 파일을 갱신**한다.
