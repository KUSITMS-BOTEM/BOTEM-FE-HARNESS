# 핵심 화면 비동기 상태 검증표

핵심 여정 화면 11개가 로딩·빈 상태·인증 만료(401)·권한 없음(403)·대상 없음(404)·서버/네트워크 오류를 어떻게 처리하는지, 그 근거가 무엇인지 정리한 표다. 기준 규칙은 [async_states.md](../.claude/rules/async_states.md)다.

- 기준 시점: 2026-12-21, `dev` 203e72d에서 조사하고 같은 날 `test/344-async-states-verification-matrix`에서 G1·G2·G5를 고친 뒤의 상태
- 403·404 열의 에러 코드는 Swagger(`/v3/api-docs`)에서 각 화면이 조회하는 GET 엔드포인트에 문서화된 응답이다. 이 서버는 HTTP 상태보다 에러 코드(`FUNDING_002` 등)로 화면 분기를 정한다.
- 근거는 단위 테스트(U)와 MSW 기반 E2E(E)다. 실서버 확인 결과는 아래 「실서버 회귀」에 따로 기록한다.

## 표기

| 표기 | 뜻                                                                  |
| ---- | ------------------------------------------------------------------- |
| ✅   | 규칙대로 처리하고, 테스트 근거가 있다                               |
| ⚠️   | 처리는 하지만 안내가 상황과 맞지 않거나, 테스트 근거가 없다         |
| ❌   | 처리가 빠졌거나 잘못된 안내를 보여 준다                             |
| —    | 해당 없음 (단건 조회라 빈 상태가 없거나, API가 그 응답을 주지 않음) |
| G*n* | 아래 「발견 사항」 번호                                             |

## 공통 처리

화면마다 따로 처리하지 않고 공통 레이어가 맡는 상태다.

| 상태                    | 처리                                                                                                                                                   | 근거               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| 401                     | [client.ts](../src/apis/client.ts)가 재발급 후 원요청을 1회 재시도한다. 재발급이 거부되면 `AUTH_EXPIRED`가 되고, 전역 Dialog 확인 뒤 랜딩으로 이동한다 | [U-client], [U-qc] |
| 재발급 일시 장애        | `REISSUE_UNAVAILABLE`로 토큰을 유지하고 "잠시 후 다시 시도" Dialog를 띄운다                                                                            | [U-client]         |
| 5xx·게이트웨이·네트워크 | 일시 장애 코드(`NETWORK_ERROR`·`INVALID_RESPONSE`·`COMMON_500`)만 최대 3회 자동 재시도한다. 비즈니스 에러는 재시도하지 않는다                          | [U-qc]             |
| 폴링 중 일시 장애       | `quietRefetch` 조회는 이미 보여 준 값을 유지하고 안내하지 않는다                                                                                       | [U-qc]             |
| 렌더 중 예외            | [error.tsx](../src/app/error.tsx)가 `ErrorView`(다시 시도·닫기)로 받는다                                                                               | [E-share]          |
| `notFound()`            | [not-found.tsx](../src/app/not-found.tsx)가 안내 없이 `/`로 replace한다(로그인 상태면 `/home`) — G3                                                    | [E-share]          |

## 검증표

| 화면 (경로)                                | 로딩                          | 빈 상태                            | 401                | 403                                    | 404                                                         | 5xx·네트워크                     |
| ------------------------------------------ | ----------------------------- | ---------------------------------- | ------------------ | -------------------------------------- | ----------------------------------------------------------- | -------------------------------- |
| 홈 (`/home`)                               | ✅ 탭별 스켈레톤 [U-home]     | ✅ 위시 추가 CTA [U-home] [E-home] | ✅ 공통 (G2 참고)  | —                                      | —                                                           | ✅ 재시도 안내 [U-home] [E-home] |
| 펀딩 상세·개설자 (`/funding/[id]`)         | ✅ 스켈레톤 [U-fd]            | —                                  | ✅ 공통            | ✅ `FUNDING_003` 안내 후 홈 [U-fd], G1 | ✅ `FUNDING_002` 안내 후 홈 [U-fd], G1                      | ⚠️ 재시도 안내 [U-fd] [E-fd], G4 |
| 공유 링크 (`/share/[key]`)                 | ✅ 서버 렌더·스켈레톤 [U-fdl] | —                                  | ✅ 공통 [U-qc], G2 | ✅ `FUNDING_046` 잠금 화면 [U-fdl]     | ⚠️ `FUNDING_002` 랜딩 이동 [E-share], G3                    | ✅ 에러 화면 [U-fdl] [E-share]   |
| 받은 서프라이즈 상세 (`/surprised/[id]`)   | ✅ 스켈레톤 [U-sd]            | —                                  | ✅ 공통 [U-qc], G2 | —                                      | ✅ `FUNDING_016` 잠금 / `FUNDING_002` notFound [U-sd], G5   | ✅ 에러 화면 [U-sd]              |
| 서프라이즈 공개 (`/surprised/[id]/reveal`) | ✅ 로딩 [U-sr]                | ✅ 메시지 0개면 결과로 [U-sr]      | ✅ 공통 [U-qc], G2 | —                                      | ✅ `FUNDING_016` 잠금 / `FUNDING_002` notFound [U-sr], G5   | ✅ 에러 화면 [U-sr]              |
| 서프라이즈 결과 (`/surprised/[id]/result`) | ✅ 스켈레톤 [U-sres]          | —                                  | ✅ 공통 [U-qc], G2 | —                                      | ✅ `FUNDING_016` 잠금 / `FUNDING_002` notFound [U-sres], G5 | ✅ 에러 화면 [U-sres]            |
| 친구 목록 (`/friends`)                     | ✅ 스켈레톤 [U-fr]            | ✅ 초대 권유 [U-fr] [E-fr]         | ✅ 공통 (G2 참고)  | —                                      | —                                                           | ✅ 재시도 안내 [U-fr]            |
| 친구 프로필 (`/friends/[id]`)              | ✅ 스켈레톤 [U-fp]            | ✅ 위시 없음 안내 [U-fws]          | ✅ 공통 [U-qc], G2 | —                                      | ✅ `FRIEND_002` notFound [U-fp], G5                         | ✅ 재시도 안내 [U-fp]            |
| 위시 상세 (`/wish/[id]`)                   | ✅ 스켈레톤 [U-wish]          | —                                  | ✅ 공통 [U-wish]   | —                                      | ✅ `WISH_002` notFound [U-wish], G3                         | ⚠️ 재시도 안내 [U-wish], G4      |
| 추천 상품 상세 (`/wish/recommended/[id]`)  | ✅ 스켈레톤 [U-prod]          | —                                  | ✅ 공통 [U-prod]   | —                                      | ✅ `PRODUCT_001` notFound [U-prod], G3                      | ⚠️ 재시도 안내 [U-prod], G4      |
| 마이 프로필 (`/my/profile`)                | ✅ 스켈레톤 [U-my]            | —                                  | ✅ 공통            | —                                      | ⚠️ `USER_001` Dialog + 재시도 안내, 테스트 없음             | ⚠️ 재시도 안내 [U-my], G4        |

서프라이즈 조회(`/api/fundings/{id}/surprise`)는 공개 전·수신자 아님·대상 없음을 모두 404로 주므로 403 열이 비어 있다. 같은 엔드포인트의 400 `FUNDING_014`(서프라이즈 아님)와 409 `FUNDING_017`(조회할 수 없는 상태)도 G5 수정으로 `notFound()` 처리한다.

## 발견 사항

G1·G2·G5는 이 브랜치에서 고쳤고, 각 수정에 추가한 테스트가 수정 전 코드에서 실패하는 것을 확인했다. G3·G4는 현재 동작을 유지하기로 했다(2026-12-21).

**G1. 펀딩 상세의 403·404를 일시 장애로 안내한다** — 수정함
`/api/fundings/{id}/management`가 `FUNDING_003`(개설자 아님)이나 `FUNDING_002`(없음·취소)를 주면, [errorMessages.ts](../src/constants/errorMessages.ts)에 두 코드가 없어서 기본 문구 "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요." Dialog가 뜬다. 화면에도 "펀딩 정보를 불러오지 못했어요"와 다시 시도가 나오지만, 다시 시도해도 같은 응답을 받는다. 다른 사람의 펀딩 URL을 직접 열거나 취소된 펀딩의 예전 링크로 들어오면 이렇게 된다. 관련 파일: [FundingDetailContainer.tsx](../src/widgets/funding/FundingDetailContainer.tsx).

- 수정: 두 코드를 [errorMessages.ts](../src/constants/errorMessages.ts)에 추가했다(`FUNDING_002` "펀딩을 찾을 수 없어요.", `FUNDING_003` "펀딩을 연 사람만 이용할 수 있어요."). 펀딩 상세는 재시도 화면 대신 `notFound()`로 홈에 보내고, 루트의 전역 Dialog가 홈에서 문구를 보여 준다. 같은 코드를 받는 다른 조회·동작도 기본 문구 대신 이 문구를 보여 준다.

**G2. 전역 Dialog를 끈 조회에서는 인증 만료 안내가 빠진다** — 수정함
[queryClient.ts](../src/lib/queryClient.ts)의 `QueryCache.onError`는 `skipGlobalError`를 `AUTH_EXPIRED`보다 먼저 확인한다. 그래서 `skipGlobalError` 조회에서 재발급이 거부되면, 랜딩으로 보내는 Dialog 없이 화면의 "다시 시도"만 남는다. 다시 시도하면 토큰 없이 요청하고 401을 받아 같은 결과가 반복된다.

- 영향: 친구 프로필(`useFriendProfileQuery`·`useHomeFundingsQuery` 둘 다 끔), 받은 서프라이즈 상세·공개·결과(`useSurpriseRevealQuery`), 공유 링크의 회원 서프라이즈 조회
- 홈과 친구 목록도 주 조회는 Dialog를 끄지만, 같은 화면의 `useMyProfileQuery`가 Dialog를 띄워 결과적으로 안내된다. 그 조회가 빠지면 같은 문제가 생긴다.
- 수정: `QueryCache`·`MutationCache`의 `onError`가 `AUTH_EXPIRED`이면 `skipGlobalError`와 상관없이 전역 Dialog를 띄우고 랜딩으로 보낸다.

**G3. 404를 안내 없이 홈으로 보낸다** — 유지
위시·추천 상품·공유 링크의 404는 `notFound()` → [not-found.tsx](../src/app/not-found.tsx)가 아무 안내 없이 `/`로 이동시킨다. 사용자는 왜 홈으로 왔는지 알 수 없다. 이 동작을 정한 결정 기록은 없다.

**G4. 조회 실패 안내가 화면마다 Dialog 유무가 다르다** — 유지
펀딩 상세·위시 상세·추천 상품·마이 프로필은 조회가 실패하면 전역 Dialog와 화면의 재시도 안내가 함께 뜬다. 홈·친구·서프라이즈 화면은 `skipGlobalError`로 화면 안내만 보여 준다. 같은 실패가 화면에 따라 다르게 보인다.

**G5. 다시 시도해도 같은 결과인 응답을 일시 장애 문구로 안내한다** — 수정함
아래 응답은 "잠시 문제가 생겼어요 / 잠시 후 다시 시도해 주세요"(`ErrorView`)나 "불러오지 못했어요 + 다시 시도"로 안내된다.

- 서프라이즈 수신자가 아니거나 없는 펀딩: `FUNDING_002`
- 서프라이즈가 아닌 펀딩: `FUNDING_014`
- 조회할 수 없는 상태: `FUNDING_017`
- 친구가 아니거나 탈퇴한 친구: `FRIEND_002`

수정: 이 코드들은 재시도 화면 대신 `notFound()`로 보낸다. 서프라이즈 코드 목록은 [useSurpriseRevealQuery.ts](../src/hooks/queries/funding/useSurpriseRevealQuery.ts)의 `SURPRISE_UNAVAILABLE_CODES` 한 곳에서 관리한다. 이 화면들은 전역 Dialog를 끈 상태라 G3처럼 안내 없이 홈으로 간다.

## 실서버 회귀

위 표의 근거는 MSW다. 여기는 실서버(`api.botem.me`)에 붙여 같은 상태가 실제로 재현되는지 확인한 기록이다. **실행하지 않은 칸은 `미측정`으로 둔다.**

### 1. API 응답 (비로그인 요청, 자동)

`curl`로 토큰 없이 읽기 요청만 보냈다. 확인일: 2026-12-21

| 요청                                 | 기대 (Swagger)  | 실제              | 결과 |
| ------------------------------------ | --------------- | ----------------- | ---- |
| `GET /api/fundings/share/{없는 키}`  | 404 FUNDING_002 | 404 `FUNDING_002` | 일치 |
| `GET /api/fundings/{id}/management`  | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/fundings/{id}/surprise`    | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/friends/{id}/profile`      | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/wishes/{id}`               | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/recommended-products/{id}` | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/users/me/profile`          | 401             | 401 `AUTH_001`    | 일치 |
| `GET /api/home/fundings`             | 401             | 401 `AUTH_001`    | 일치 |

Swagger에는 401 응답의 코드가 적혀 있지 않았다. 실서버는 `AUTH_001`을 준다. 이 코드는 [client.ts](../src/apis/client.ts)의 재발급 흐름이 받아 처리하므로 화면에는 나오지 않는다.

### 2. 화면 회귀 (로그인, 수동)

카카오 로그인을 자동화할 수 없어 사람이 직접 실행한다.

- 실행: 확인할 브랜치에서 `NEXT_PUBLIC_MSW_ENABLED=0 pnpm dev`. 셸에서 준 값이 `.env`보다 우선해 MSW만 끄고, API 주소는 `.env`의 `https://api.botem.me`를 쓴다. 로컬 로그인은 BFF가 중계한다([auth_bff_local_dev.md](decisions/auth_bff_local_dev.md))
- 브라우저: Chrome DevTools 모바일 에뮬레이션(390px)
- 존재하지 않는 id는 `999999`를 쓴다

| #   | 화면·상태               | 재현 방법                                                                                                                     | 기대 결과                                                    | 결과   | 비고                                                                                                                                                                                                                                                           |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 홈 로딩·성공            | 펀딩이 있는 계정으로 `/home`                                                                                                  | 스켈레톤 뒤 펀딩 카드                                        | 통과   | MSW 워커 없이 `api.botem.me`로 요청, 카드 3개                                                                                                                                                                                                                  |
| 2   | 홈 빈 상태              | 펀딩·위시가 없는 계정으로 `/home`                                                                                             | 빈 화면 안내와 "위시 추가하기"                               | 미측정 | 펀딩·위시가 없는 계정이 없어 재현하지 못함                                                                                                                                                                                                                     |
| 3   | 홈 조회 실패·재시도     | DevTools Network의 요청 차단에 `*api/home/fundings*`를 넣고 새로고침 → 차단 해제 → "다시 시도"                                | 재시도 안내 → 펀딩 카드                                      | 통과   | 요청 차단 대신 페이지의 `fetch`를 감싸 네트워크 실패를 흉내 냄                                                                                                                                                                                                 |
| 4   | 펀딩 상세 성공          | 홈에서 내 진행 중 펀딩 카드                                                                                                   | 상세 화면                                                    | 통과   | `/funding/21`                                                                                                                                                                                                                                                  |
| 5   | 펀딩 상세 404 (G1)      | `/funding/999999`                                                                                                             | 홈으로 이동, "펀딩을 찾을 수 없어요." Dialog                 | 통과   | 404 `FUNDING_002`                                                                                                                                                                                                                                              |
| 6   | 펀딩 상세 403 (G1)      | 다른 계정의 공유 링크를 열어 Network의 `/api/fundings/share/{key}` 응답에서 `fundingId`를 확인 → `/funding/{그 id}`           | 홈으로 이동, "펀딩을 연 사람만 이용할 수 있어요." Dialog     | 통과   | 친구 프로필 응답의 펀딩 id로 확인, 403 `FUNDING_003`                                                                                                                                                                                                           |
| 7   | 공유 링크 비회원        | 시크릿 창에서 진행 중 펀딩의 공유 링크                                                                                        | 상세와 "보태러 가기"                                         | 통과   | 분리된 브라우저 컨텍스트에서 확인, "보태러 가기"·"내 보탬 확인" 노출                                                                                                                                                                                           |
| 8   | 공유 링크 404 (G3)      | 시크릿 창에서 `/share/no-such-key`                                                                                            | 안내 없이 랜딩으로 이동                                      | 통과   | `/`로 이동                                                                                                                                                                                                                                                     |
| 9   | 친구 목록               | `/friends`                                                                                                                    | 친구 목록, 친구가 없으면 "아직 친구가 없어요"                | 통과   | 친구 7명. 빈 상태는 재현하지 못함                                                                                                                                                                                                                              |
| 10  | 친구 프로필 404 (G5)    | `/friends/999999`                                                                                                             | 안내 없이 홈으로 이동                                        | 통과   | 404 `FRIEND_002`                                                                                                                                                                                                                                               |
| 11  | 받은 서프라이즈 (G5)    | `/surprised/999999`                                                                                                           | 안내 없이 홈으로 이동                                        | 통과   | 404 `FUNDING_002`                                                                                                                                                                                                                                              |
| 12  | 위시·추천 상품 404 (G3) | `/wish/999999`, `/wish/recommended/999999`                                                                                    | 각각 안내 없이 홈으로 이동                                   | 통과   | 404 `WISH_002`, 404 `PRODUCT_001`                                                                                                                                                                                                                              |
| 13  | 인증 만료 (G2)          | DevTools Application → Cookies → `localhost`에서 `refreshToken`만 지우고(`isLoggedIn`은 남김) `/friends/{친구 id}`를 새로고침 | "인증이 만료되었습니다. 다시 로그인해주세요." → 확인 시 랜딩 | 통과   | 재발급 요청의 쿠키를 빼 실서버가 401 `AUTH_002`로 거부하게 함. 처음에는 확인 뒤 `/home`에 도착했다 — 로컬 BFF가 `isLoggedIn`을 HttpOnly로 다시 발급해 클라이언트가 지우지 못했다. BFF가 백엔드처럼 HttpOnly 없이 발급하게 고친 뒤 `/`에 도착하고 쿠키도 지워짐 |

- 점검자: seyun31 (Claude Code가 Chrome DevTools MCP로 함께 실행)
- 점검일: 2026-12-21
- 브랜치·커밋: `test/344-async-states-verification-matrix`, `203e72d` 위 커밋 전 작업 트리(G1·G2·G5 수정, 로컬 BFF `isLoggedIn` 수정 포함)

## 한계

- 403·404 코드는 Swagger 문서 기준이다. 실서버에서는 비로그인으로 확인할 수 있는 공유 링크 404와 401만 확인했다(「실서버 회귀」 1). 로그인 뒤의 403·404는 화면 회귀(같은 절 2)에서 확인한다.
- 핵심 화면이 쓰는 주 조회만 봤다. 시트 안 보조 조회(롤링페이퍼, 감사 카드 친구 목록 등)와 mutation 실패는 이 표에 넣지 않았다.

[U-client]: ../src/apis/__tests__/client.test.ts
[U-qc]: ../src/lib/__tests__/queryClient.test.ts
[U-home]: ../src/widgets/home/__tests__/HomeFundingTab.test.tsx
[E-home]: ../e2e/home/load-states.spec.ts
[U-fd]: ../src/widgets/funding/__tests__/FundingDetailContainer.test.tsx
[E-fd]: ../e2e/funding/detail-load-error.spec.ts
[U-fdl]: ../src/widgets/funding/__tests__/FundingDetailLoader.test.tsx
[E-share]: ../e2e/share/participation.spec.ts
[U-sd]: ../src/widgets/funding/__tests__/SurpriseDetailContainer.test.tsx
[U-sr]: ../src/widgets/funding/__tests__/SurpriseRevealContainer.test.tsx
[U-sres]: ../src/widgets/funding/__tests__/SurpriseResultContainer.test.tsx
[U-fr]: ../src/widgets/friend/__tests__/FriendsContainer.test.tsx
[E-fr]: ../e2e/friends/friends-empty.spec.ts
[U-fp]: ../src/widgets/friend/__tests__/FriendProfileContainer.test.tsx
[U-fws]: ../src/widgets/friend/__tests__/FriendWishSection.test.tsx
[U-wish]: ../src/widgets/wish/__tests__/WishDetailContainer.test.tsx
[U-prod]: ../src/widgets/recommended-product/__tests__/RecommendedProductDetailContainer.test.tsx
[U-my]: ../src/widgets/user/__tests__/MyProfileContainer.test.tsx
