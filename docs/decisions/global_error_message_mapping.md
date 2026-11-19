# 결정: 에러 코드별 노출 메시지·처리 방식을 어떻게 정했나

> 작성일: 2026-11-13

## 맥락

이슈 #91(`refactor/91-api-error-dialog`) — 백엔드(BOTEM-BE) Swagger에 문서화된 에러코드 18개와 FE 자체 생성 코드 5개, 총 23개에 대해 "어떤 메시지를 보여줄지", "Dialog/Toast/인라인 중 무엇으로 보여줄지"를 코드 하나씩 정해야 했다. 전역 에러 Dialog(Zustand store)를 만들기 전에 이 매핑이 먼저 확정되어야 구현에 들어갈 수 있다.

Swagger OpenAPI 스펙(`https://api.botem.site/v3/api-docs`)을 직접 받아 각 코드의 실제 메시지 텍스트를 추출하고, 기존 `resolveWishErrorAction`/`resolveRecommendedProductErrorAction`·`client.ts`·`queryClient.ts`의 기존 처리를 대조해 표를 만들었다.

## 결정

1. **전체 매핑은 `src/constants/errorMessages.ts`가 단일 소스다.** 아래 표가 그 내용의 근거 기록이다.
2. **기본 처리 방식은 Dialog로 통일한다.** Toast·인라인이 더 적합해 보이는 코드도 지금은 Dialog로 두고, 아래 "보류 항목"에 모아 추후 직접 보고 전환한다.
3. **notFound·정상 분기 신호 코드는 전역 Dialog 대상에서 제외한다** (`action: "none"`) — 이미 전용 로직이 있거나 에러가 아니기 때문.
4. **AUTH_001·AUTH_002·AUTH_003·REISSUE_FAILED는 매핑 테이블에 넣을 필요가 없다는 질문에 대한 답: 넣긴 하지만 `action: "none"`.** `src/apis/client.ts`의 reissue 흐름(토큰 만료 시 자동 재시도 → 실패하면 `AUTH_EXPIRED`로 치환)에서 전부 가로채져 **UI에 절대 도달하지 않는다.** 사용자에게 실제로 보이는 인증 에러는 `AUTH_EXPIRED`(인증 거부)와 `REISSUE_UNAVAILABLE`(일시 장애) 두 가지뿐이다. 문서화 완전성을 위해 테이블에는 남겨둔다.
5. **USER_001(사용자 없음)은 단순 안내 Dialog만 띄운다.** 로그아웃 처리나 재로그인 유도 등 추가 로직은 넣지 않는다.
6. **Sentry 리포트 대상(`queryClient.ts`의 `REPORTED_API_ERROR_CODES`)에 아래 3개를 추가한다 (구현 완료):**
   - `AUTH_005`(허용되지 않은 redirect URI) — 운영 중 발생하면 FE/BE 배포 설정 불일치 신호이므로 추가
   - `UNKNOWN_ERROR`(서버 응답에 `error.code` 없음) — 계약 위반 신호이므로 추가
   - `USER_003`(펀딩 확인 기능 미연결, 503) — 외부 연동 장애 신호이므로 추가

## 전체 매핑 표

| 코드                | HTTP | Swagger/FE 메시지                                                           | 처리(`action`) | 비고                                                                                                               |
| ------------------- | ---- | --------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------ |
| AUTH_001            | 401  | _(미문서화, 추정)_                                                          | none           | client.ts reissue 흐름에서 가로채짐, UI 미도달                                                                     |
| AUTH_002            | 401  | 유효하지 않은 토큰입니다.                                                   | none           | 위와 동일                                                                                                          |
| AUTH_003            | 401  | 만료된 토큰입니다.                                                          | none           | 위와 동일                                                                                                          |
| AUTH_004            | -    | 카카오 로그인에 실패했어요. 다시 시도해주세요.                              | dialog         |                                                                                                                    |
| AUTH_005            | -    | 로그인 중 문제가 발생했어요.                                                | dialog         | Sentry 리포트 대상(위 6번)                                                                                         |
| COMMON_001          | 400  | 입력값을 다시 확인해주세요.                                                 | dialog         | **보류: Toast 전환 검토 대상**                                                                                     |
| HOME_001            | 409  | 홈에 표시할 펀딩이 존재합니다.                                              | none           | 에러 아님, 정상 분기 신호                                                                                          |
| PAYOUT_ACCOUNT_004  | 400  | 계좌번호 형식이 올바르지 않습니다.                                          | inline         | 폼 필드 에러                                                                                                       |
| PRODUCT_001         | 404  | 추천 상품을 찾을 수 없습니다.                                               | none           | resolveRecommendedProductErrorAction이 notFound로 전용 처리                                                        |
| PRODUCT_002         | 409  | 판매가 종료된 상품입니다.                                                   | dialog         | **보류: Toast 전환 검토 대상**                                                                                     |
| PRODUCT_003         | 400  | https://로 시작하는 링크를 붙여넣어 주세요.                                 | inline         | 폼 필드 에러                                                                                                       |
| PRODUCT_004         | 400  | 쿠팡 상품 링크만 보낼 수 있어요.                                            | inline         | 폼 필드 에러                                                                                                       |
| USER_001            | 404  | 사용자 정보를 불러올 수 없어요.                                             | dialog         | 단순 안내만, 로그아웃/재로그인 유도 없음(위 5번)                                                                   |
| USER_002            | 409  | 진행 중인 펀딩이 끝난 뒤 탈퇴할 수 있어요.                                  | dialog         |                                                                                                                    |
| USER_003            | 503  | 현재 회원 탈퇴 가능 여부를 확인할 수 없습니다.                              | dialog         | Sentry 리포트 대상(위 6번)                                                                                         |
| USER_004            | 409  | 이미 온보딩을 완료한 사용자입니다.                                          | redirect       | Dialog 없이 리다이렉트                                                                                             |
| WISH_001            | 409  | 이미 위시에 담은 상품입니다.                                                | dialog         | **보류: Toast 전환 검토 대상**                                                                                     |
| WISH_002            | 404  | 위시를 찾을 수 없습니다.                                                    | none           | resolveWishErrorAction이 notFound로 전용 처리                                                                      |
| WISH_003            | 409  | 펀딩 중인 위시는 삭제할 수 없습니다.                                        | dialog         |                                                                                                                    |
| NETWORK_ERROR       | -    | 서버와 통신 중 오류가 발생했습니다.                                         | dialog         | 이미 Sentry 리포트 대상                                                                                            |
| INVALID_RESPONSE    | -    | 서버 응답을 처리할 수 없습니다.                                             | dialog         | 이미 Sentry 리포트 대상                                                                                            |
| AUTH_EXPIRED        | -    | 인증이 만료되었습니다. 다시 로그인해주세요.                                 | dialog         | reissue가 401/403 등 인증 거부일 때. 확인 시 accessToken·isLoggedIn 쿠키 삭제 후 `/`로 이동(`queryClient.ts`)      |
| REISSUE_UNAVAILABLE | -    | 일시적인 문제로 로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해주세요. | dialog         | reissue가 5xx·timeout·네트워크 오류로 1회 재시도 후에도 실패할 때. 로그아웃·이동 없이 안내만 하고 accessToken 유지 |
| REISSUE_FAILED      | -    | 토큰 재발급에 실패했습니다.                                                 | none           | reissueOrThrow가 즉시 AUTH_EXPIRED로 치환, UI 미도달                                                               |
| UNKNOWN_ERROR       | -    | 알 수 없는 오류가 발생했어요.                                               | dialog         | Sentry 리포트 대상(위 6번)                                                                                         |

## 근거

- Dialog 우선 통일은 "일단 동작하는 하나의 경로로 통합 → 실제 사용해보고 UX가 안 맞는 지점만 골라서 Toast/인라인으로 뺀다"는 점진적 접근. 전역 Dialog store를 먼저 완성하는 게 이번 작업의 목표이므로, Toast까지 같이 설계하면 범위가 커진다.
- notFound·정상 분기 신호(`PRODUCT_001`·`WISH_002`·`HOME_001`)는 이미 호출부에 전용 처리가 있어 전역 Dialog로 묶으면 오히려 기존 흐름을 깨뜨린다.
- `AUTH_001`~`003`·`REISSUE_FAILED`를 `action: "none"`으로 테이블에 남겨두는 이유: 나중에 누가 "이 코드들 메시지는 왜 없지?"라고 다시 물을 수 있으므로, 안 보이는 이유(가로채짐)를 코드 주석과 이 문서에 동시에 남긴다.

## 버린 대안

- **COMMON_001·PRODUCT_002·WISH_001을 지금 바로 Toast로 구현** — 검토했지만 전역 Toast 시스템이 아직 없고, 이번 작업 범위(Dialog store 신설)를 벗어나므로 보류.
- **USER_001에서 로그아웃 처리까지 자동화** — 검토했지만 "사용자 없음"이 발생하는 구체적 시나리오(탈퇴된 계정으로 재접근 등)가 아직 명확하지 않아, 과도한 처리로 판단해 단순 안내로 축소.

## 영향

- 앞으로 새 에러코드가 추가되면 `src/constants/errorMessages.ts`의 `ERROR_MESSAGES`에 먼저 등록한다. 없는 코드는 `DEFAULT_ERROR_MESSAGE`로 폴백한다.
- 전역 Dialog store 구현 시 `action: "dialog"`인 코드만 구독해서 띄운다. `"inline"`은 폼 컴포넌트가 직접 `ApiError.message`를 사용하고, `"none"`은 기존 전용 로직을 그대로 둔다.
- `queryClient.ts`의 `REPORTED_API_ERROR_CODES`에 `AUTH_005`·`UNKNOWN_ERROR`·`USER_003` 추가는 완료했다(위 결정 6번).
- "보류: Toast 전환 검토 대상"으로 표시한 `COMMON_001`·`PRODUCT_002`·`WISH_001`은 전역 Dialog 적용 후 실제 화면에서 확인하고 전환 여부를 다시 결정한다.
