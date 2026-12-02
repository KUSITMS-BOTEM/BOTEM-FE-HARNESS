# Troubleshootings

프로젝트 종료 후 "성능 최적화·트러블슈팅을 무엇을 어떻게 해결했는지" 돌아보기 위한 기록. 각 파일이 원본이고, 이 README가 유일한 색인이다.

[learnings](../learnings/README.md)(디버깅 중 참고하는 원인·결론 모음)와 달리, 여기는 **문제 → 과정 → 해결 → 개선 수치**를 한 편의 사례로 남기는 회고용이다.

## 기록

| 사례                                                                                             | 분류       | 한 줄 요약                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [wish_add_cache_prefill.md](wish_add_cache_prefill.md)                                           | 최적화     | 위시 담기 직후 상세 진입 시 스켈레톤이 뜨던 것을 캐시 프리필로 제거                                                                                                                           |
| [wish_add_double_submit.md](wish_add_double_submit.md)                                           | 트러블슈팅 | isPending 비활성화로도 새던 담기 버튼 연타 중복 요청을 ref 동기 잠금으로 차단 (이후 state 잠금으로 전환)                                                                                      |
| [funding_cta_keyboard_hide.md](funding_cta_keyboard_hide.md)                                     | 트러블슈팅 | 모바일 키보드 위에 뜨던 펀딩 정보 하단 CTA를 텍스트 필드 focus·blur로 숨김                                                                                                                    |
| [rolling_paper_card_click_area.md](rolling_paper_card_click_area.md)                             | 트러블슈팅 | 겹쳐 쌓인 투명 래퍼가 클릭을 가로채 편지지 왼쪽 띠만 눌리던 것을 pointer-events로 해결                                                                                                        |
| [token_reissue_failure_handling.md](token_reissue_failure_handling.md)                           | 트러블슈팅 | 토큰 재발급 실패 시 약 7초 지연·이동 없음·일시 장애의 로그아웃 오인을 재시도 제외, 장애 구분, isLoggedIn 삭제로 해결                                                                          |
| [user_input_xss_url_guard.md](user_input_xss_url_guard.md)                                       | 트러블슈팅 | 입력 컴포넌트 XSS 점검 결과 DOMPurify 대신 서버 productUrl의 window.open에 기존 isValidUrl 검증을 적용                                                                                        |
| [server_component_msw.md](server_component_msw.md)                                               | 트러블슈팅 | 목 모드에서도 서버 컴포넌트 fetch가 MSW를 안 타 실서버 변경에 터지던 것을 msw/node + instrumentation으로 해결                                                                                 |
| [gift_choice_popup_blocked.md](gift_choice_popup_blocked.md)                                     | 트러블슈팅 | 선물 선택 API 응답 뒤 쿠팡 새 탭이 팝업 차단될 때를 대비해 빈 탭 선오픈 + 차단 시 지금 탭 이동으로 처리                                                                                       |
| [remaining_amount_client_estimate.md](remaining_amount_client_estimate.md)                       | 트러블슈팅 | 정수 달성률로 역산한 남은 금액이 서버 검증(FUNDING_022)과 어긋나던 것을 서버 `remainingAmount` 필드 사용으로 해결                                                                             |
| [share_skeleton_hydrate_overwrite.md](share_skeleton_hydrate_overwrite.md)                       | 트러블슈팅 | 보태기 완료 후 공유 화면 스켈레톤이 안 풀리던 것을 회원에게 서버 hydrate를 건너뛰어 해결(dataUpdateCount 되감김)                                                                              |
| [home_error_dialog_loop.md](home_error_dialog_loop.md)                                           | 트러블슈팅 | 서버 500·정상 409가 전역 다이얼로그로 반복되던 것을 메뉴 열 때만 조회 + 호출부 quiet 조회로 해결                                                                                              |
| [share_link_login_return_after_expiry.md](share_link_login_return_after_expiry.md)               | 트러블슈팅 | 인앱에서 인증 만료 후 로그인하면 /home으로 가던 것을 만료 시 /share 경로 저장 + 랜딩 로그인 이어받기로 해결(실기기 미검증)                                                                    |
| [share_image_product_photo_missing_webkit.md](share_image_product_photo_missing_webkit.md)       | 트러블슈팅 | WebKit에서 저장한 카드에 상품 사진이 빠지던 것을 캔버스에 한 번 그리고 0.5초 뒤 다시 그려 해결(실기기 미검증)                                                                                 |
| [render_blocking_css_unused_font.md](render_blocking_css_unused_font.md)                         | 최적화     | 쓰지 않는 Geist 폰트가 만들던 렌더 차단 CSS와 preload를 제거 (LCP 6.9s → 6.6s, 전송량 -53KB)                                                                                                  |
| [pretendard_two_tier_subset.md](pretendard_two_tier_subset.md)                                   | 최적화     | Pretendard를 화면 문구 글자와 나머지로 나눠 랜딩 폰트 전송량을 621KB → 209KB로 감소                                                                                                           |
| [kakao_callback_blank_screen_waterfall.md](kakao_callback_blank_screen_waterfall.md)             | 최적화     | 로그인 콜백의 빈 화면과 순차 로딩을 Suspense fallback과 프로필 확인 화면 prefetch로 개선 (스피너 약 2.1s → 0.9s)                                                                              |
| [a2z_two_tier_subset_kern.md](a2z_two_tier_subset_kern.md)                                       | 최적화     | A2Z를 2단 서브셋으로 나눠 랜딩 폰트 전송량을 209KB → 141KB로 줄이고, 서브셋 도구가 버리던 글자 간격 보정(kern)을 복원                                                                         |
| [hero_motion_css_animation.md](hero_motion_css_animation.md)                                     | 최적화     | 랜딩 중앙 애니메이션을 CSS 애니메이션으로 옮겨 framer-motion을 빼고 TBT 358 → 140ms, Performance 0.75 → 0.85                                                                                  |
| [payout_account_transition_prefetch.md](payout_account_transition_prefetch.md)                   | 최적화     | 계좌 입력 화면을 미리 받아 "다음으로"를 누른 뒤의 화면 전환을 611 → 57ms로 단축                                                                                                               |
| [home_lcp_image_priority_lazy_sheets.md](home_lcp_image_priority_lazy_sheets.md)                 | 최적화     | 홈 첫 카드 사진 우선 로딩과 닫힌 시트·다이얼로그 지연 로딩으로 첫 화면 JS 687 → 592KB, LCP 7.3s → 6.6s (MSW 빌드)                                                                             |
| [recommended_wish_static_title_first.md](recommended_wish_static_title_first.md)                 | 최적화     | 추천 위시의 제목·칩을 목록 응답 전에 보여줘 제목 글꼴 요청을 1.44 → 0.36s로 앞당김(점수·LCP는 그대로)                                                                                         |
| [recommended_wish_image_priority_revert.md](recommended_wish_image_priority_revert.md)           | 최적화     | 첫 6장 이미지 즉시 로딩을 적용했으나 반복 측정에서 LCP 개선이 없고 `simulate`는 5.39 → 6.27s로 나빠져 되돌림                                                                                  |
| [recommended_wish_product_image_optimization.md](recommended_wish_product_image_optimization.md) | 최적화     | 추천 위시의 720px PNG 상품 이미지를 S3 경로에 한해 Next 이미지 최적화로 바꿔 LCP 15.07 → 5.05s, Performance 71 → 80 (WebP 원본 교체 뒤 원복)                                                  |
| [my_profile_initial_js_widget_import.md](my_profile_initial_js_widget_import.md)                 | 최적화     | 내 프로필이 상수 때문에 회원가입 컨테이너를 import해 날짜 선택까지 싣던 것을 끊어 첫 화면 JS 462 → 405KB (LazyMotion 전환은 실험 후 보류)                                                     |
| [reload_token_reissue_before_first_request.md](reload_token_reissue_before_first_request.md)     | 최적화     | 새로고침 직후 토큰 없이 보내 401 → 재발급 → 재시도하던 것을 로그인 화면에서 첫 요청 전 재발급으로 바꿔 401 0건, 데이터 도착 약 −310ms (401 재현 MSW 빌드, 운영은 미측정)                      |
| [home_no_funding_parallel_request.md](home_no_funding_parallel_request.md)                       | 최적화     | 펀딩 목록 응답 뒤에 나가던 no-funding 요청을 동시에 보내 펀딩 없는 홈 LCP 2,284 → 1,482ms였으나, 펀딩 있는 홈의 409가 콘솔 에러로 잡혀 권장사항 100 → 96이 돼 되돌림(BE 응답 변경 요청)       |
| [msw_mock_chunk_faker_removal.md](msw_mock_chunk_faker_removal.md)                               | 최적화     | 측정 빌드 목 청크에서 faker를 빼 첫 화면 JS -158KB, `/my/profile` LCP 5.1 → 4.3s, 홈 목 사진을 정적 파일로 바꿔 `/home` 75 → 79 (inlineCss는 HTML 3 → 74KB로 FCP가 늦어져 되돌림)             |
| [share_page_hidden_card_lcp.md](share_page_hidden_card_lcp.md)                                   | 최적화     | 공유 페이지의 진행률 카드를 JS 전에 보여주고 상품 사진·닫힌 시트·장식 마스크를 손봐 LCP 4.25 → 0.62s(`devtools` 5.20 → 2.42s), 전송량 868 → 427KB                                             |
| [funding_detail_lazy_sheets.md](funding_detail_lazy_sheets.md)                                   | 최적화     | 펀딩 상세의 닫힌 시트·플로우 12개를 지연 로딩해 첫 화면 JS 518 → 432KB, LCP 5,539 → 5,242ms (MSW 빌드). 코드 로딩 실패는 재시도 후 그 시트만 안내                                             |
| [rolling_paper_page_performance.md](rolling_paper_page_performance.md)                           | 최적화     | 롤링페이퍼 편지 사진을 원본으로 올리던 것을 업로드 때 긴 변 1080px로 줄여, 1.6Mbps에서 사진 2장 대기 54.6s → 6.4s (합성 사진, Lighthouse는 서비스워커 요청을 감속하지 않아 프록시로 측정)     |
| [logout_full_reload_cache_clear.md](logout_full_reload_cache_clear.md)                           | 트러블슈팅 | 로그아웃·탈퇴 뒤 이전 계정 캐시가 남던 것(지운 키도 남은 화면이 다시 채움)을 전체 새로고침으로 바꿔 남은 쿼리 9 → 0개, sessionStorage 2 → 0개                                                 |
| [page_exit_recover_full_reload.md](page_exit_recover_full_reload.md)                             | 트러블슈팅 | 전체 새로고침 이동이 1.5초보다 늦으면 퇴장 복구 타이머가 회원가입 화면을 되돌리던 것을 `exitPage`의 `{ recover: false }`로 해결 (타이머 1 → 0개, 실브라우저 미측정)                           |
| [recommended_funding_badge_in_progress.md](recommended_funding_badge_in_progress.md)             | 트러블슈팅 | 추천 상품 '펀딩 중' 뱃지를 `fundingId`로 판단해 마감된 펀딩에도 붙던 것을 BE 문서대로 `fundingInProgress`로 수정                                                                              |
| [recommended_product_stale_time_hold.md](recommended_product_stale_time_hold.md)                 | 최적화     | 추천 상품 `staleTime`은 재진입 요청 4 → 2건(추정)이지만 화면 반응 차이가 없고 '펀딩 중' 표시가 틀릴 위험이 있어 측정 후 보류                                                                  |
| [share_image_font_embed_delay.md](share_image_font_embed_delay.md)                               | 최적화     | 공유 이미지를 만들며 글꼴 16개를 다시 받던 것을 카드 글자에 필요한 글꼴만 넣어, "공유하기" → 공유창 10.2 → 1.7s (제한 네트워크·CPU, 실기기 미측정)                                            |
| [complete_page_transition_prefetch.md](complete_page_transition_prefetch.md)                     | 최적화     | 동적 라우트인 완료 화면을 마지막 입력 단계에서 `full` prefetch해 "완료하기" → URL 전환 1.03 → 0.51s (기본 `router.prefetch`는 효과 없음, 회원·실기기 미측정)                                  |
| [deposit_confirm_optimistic_update.md](deposit_confirm_optimistic_update.md)                     | 최적화     | 입금 확인 처리 시 확인 대기 목록을 낙관적으로 갱신해 재조회 대기를 제거 (시간 미측정)                                                                                                         |
| [deposit_undo_optimistic_update.md](deposit_undo_optimistic_update.md)                           | 최적화     | 입금 확인 "실행 취소"도 응답 전에 항목을 서버 순서(참여 시각 오름차순)로 되살려 대기를 제거 (시간 미측정)                                                                                     |
| [a11y_gate_baseline_and_fixes.md](a11y_gate_baseline_and_fixes.md)                               | 트러블슈팅 | 확대 허용·날짜 휠 키보드·페이지 이동 안내를 고치고 jsx-a11y·Storybook axe·E2E axe를 PR 게이트로 묶음 (E2E 위반 화면 24 → 0, Lighthouse 접근성 89~94 → 95~100, 색 대비는 디자인 결정으로 제외) |
| [surprise_gift_verify_share_forbidden.md](surprise_gift_verify_share_forbidden.md)               | 트러블슈팅 | 서프라이즈 받는 사람의 인증 공유 시트가 개설자 전용 API(403)를 불러 약 7.9초 뒤 실패하던 것을 받는 사람용 API로 나눠 해결 (원인은 운영 응답으로 확인, 수정 후 운영 미검증)                    |
| [query_cache_strategy.md](query_cache_strategy.md)                                               | 최적화     | 쿼리 26개 중 4개만 있던 캐시 시간을 변경 원인 기준 3등급 상수로 정리해 24개에 적용 (대표 흐름의 API 요청 40건 → 10건, MSW dev 측정)                                                           |
| [lighthouse_ci_share_error_page.md](lighthouse_ci_share_error_page.md)                           | 트러블슈팅 | API 주소가 없어 CI Lighthouse가 `/share/12` 대신 오류 화면을 재던 것을 고치고, 추천 위시·인증 결과·위시 프로필의 로컬 기준값을 기록 (수정 후 CI 미측정)                                       |
| [lighthouse_ci_score_variance.md](lighthouse_ci_score_variance.md)                               | 트러블슈팅 | CI마다 달라지던 Lighthouse 점수의 원인을 PR 7개 리포트로 좁히고, 고정 1.1배 대신 러너 CPU를 재서 감속 배율을 계산하고 측정을 3회로 늘림 (CI 흔들림 감소는 미측정)                             |
| [api_preconnect_first_request.md](api_preconnect_first_request.md)                               | 최적화     | 로그인 화면에서 API 서버 연결을 미리 열어 첫 API 요청 대기를 61.5 → 15.5ms로 단축 (로컬 실제 빌드, Lighthouse 점수는 78로 그대로, 모바일·운영은 미측정)                                       |
| [sentry_deferred_init.md](sentry_deferred_init.md)                                               | 최적화     | Sentry를 페이지 로드 뒤에 받아 `/home` Performance 78 → 80, LCP 5.7 → 5.2s (MSW 빌드). 로드 전 에러도 보고되는 것을 확인했고, 팀 합의 전·운영 미측정                                          |
| [my_profile_skeleton_cls.md](my_profile_skeleton_cls.md)                                         | 최적화     | 내 프로필 로딩 점을 실제 배치 크기의 스켈레톤으로 바꿔 CLS 0.168 → 0, Performance 76 → 83 (MSW 빌드, MSW 없는 빌드는 83 → 86. LCP는 그대로)                                                   |

## 새 기록 추가

- 파일명은 snake_case `.md` (예: `wish_add_cache_prefill.md`). 파일을 추가하면 위 「기록」 표에 한 줄을 반드시 추가한다.
- 분류는 `최적화` / `트러블슈팅` 중 하나.
- 아래 양식을 따른다. **수치를 측정하지 않았다면 지어내지 말고 `미측정`으로 적고**, 측정할 방법을 함께 남긴다.

## 양식

```markdown
# {제목}

- 분류: 최적화 | 트러블슈팅
- 날짜: YYYY-MM-DD
- 관련: 이슈·PR 번호, 브랜치, 핵심 파일 경로

## 문제 상황

무엇이 문제였는지, 사용자·개발자 입장에서 어떻게 보였는지.

## 과정

원인을 어떻게 좁혔는지, 검토했다가 버린 대안과 그 이유.

## 해결

실제로 바꾼 것 (핵심 코드·파일 경로).

## 개선 결과

| 지표 | 개선 전 | 개선 후 | 측정 도구 |
| ---- | ------- | ------- | --------- |

측정 조건(환경·반복 횟수·네트워크 등)과, 측정하지 못한 항목은 `미측정`으로 명시.

## 남은 한계

해결로도 남는 것, 후속 과제.
```

| [unit_test_parallel_flaky.md](unit_test_parallel_flaky.md) | 트러블슈팅 | 병렬 실행 시 간헐 시간 초과를 지연 로딩 시트 선행 import·붙여넣기 대체로 해결하고 임시 타임아웃을 낮춤 |
