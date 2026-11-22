# 공유 링크는 추측 불가능한 shareKey로, API 경로는 참여자(shareKey)·개설자(fundingId)로 나눈다

> 작성일: 2026-11-22

## 맥락

공유 링크가 `/share/{fundingId}`(숫자 ID)였고, 참여자용 API도 `/api/fundings/{fundingId}/...`였다. 숫자 ID를 순차 대입하면 인증 없이 사연·참여자 이름을 조회할 수 있었고, 공개 전 서프라이즈도 미리 볼 수 있었다. 백엔드가 이를 막으면서 참여자용 API를 공유 키 경로로 옮겼고(2026-11-20 Swagger 확인), 프론트는 어떤 API를 어느 키로 부를지, 구 링크를 어떻게 할지 정해야 했다.

제약:

- 개설자용 API(`management`·`close`·`extension`·`decisions`·`surprise*` 등)는 인증으로 보호되고 개설자 본인 여부를 서버가 검증한다.
- 공유 상세·보태기·업로드 URL은 비회원이 로그인 없이 쓴다. 이 경로는 키를 아는 사람만 접근해야 한다.
- 개설자 화면에서 공유 링크를 만들려면 응답에 `shareKey`가 있어야 한다.

## 결정

- **참여자용 API는 `/api/fundings/share/{shareKey}/...`** 를 쓴다(상세, 금액·메시지 보태기, `transfer-sent`, `contributions/me`, `guest/*`, 수정, `rolling-paper-attachments/upload-url`). 감사카드는 `/api/thank-cards/{shareKey}`, 위시 프로필은 `/api/wish-profiles/{wishProfileKey}`.
- **개설자용 API는 `{fundingId}`를 유지한다.** 개설자 화면 라우트(`/funding/{fundingId}`)도 그대로다.
- 공유 링크와 라우트는 `/share/[shareKey]`(+`complete`)이고, 링크는 응답의 `shareKey`로 만든다. 개설자가 자기 공유 링크로 오면 응답의 `fundingId`로 `/funding/{id}`에 보낸다.
- 참여자용 쿼리 키는 `["fundings", "share", shareKey, ...]`, 개설자용은 기존 `["fundings", fundingId, ...]`로 둔다.

## 근거

- 키를 추측할 수 없으면 순차 스캔이 불가능하다. 가장 작은 변경으로 노출면을 줄인다.
- 개설자 API까지 `shareKey`로 통일할 이유가 없다. 이미 인증이 보호하고, `shareKey`는 링크로 퍼지는 값이라 관리 기능의 키로 쓰면 오히려 노출 가치가 커진다.
- 서버 컴포넌트(OG 미리보기·prefetch)가 공개 GET으로 `shareKey`만 받아 동작하므로 [funding_detail_route_split.md](funding_detail_route_split.md)의 인증 경계 분리 구조가 그대로 유지된다.
- 감수하는 것: 같은 펀딩을 참여자(shareKey)·개설자(fundingId) 두 키로 조회해서 쿼리 키와 캐시가 둘로 나뉜다. 한쪽에서 바꾼 뒤 다른 쪽 캐시를 무효화할 때 키를 헷갈리지 않아야 한다.
- 키를 숨기는 것만으로는 공개 전 서프라이즈 노출을 막지 못한다. 상태(공개 전/후)에 따른 사연·참여자 이름 노출 범위 제한은 서버 책임이다. 프론트에서 가리는 건 보안이 아니다.

## 버린 대안

- **전부 `shareKey`로 통일** — 개설자 API까지 링크로 퍼지는 값에 묶게 되고, 서버가 이미 인증으로 막는 영역이라 얻는 게 없다.
- **숫자 ID 경로를 그대로 두고 링크에만 별칭을 붙임** — 서버가 숫자 ID 조회를 열어 두면 순차 스캔이 그대로 가능하다.
- **구 숫자 ID 링크를 `shareKey`로 리다이렉트** — 호환이 꼭 필요할 때만, 공개된 펀딩에 한해 허용할 수 있으나 보안 목적이면 차단이 낫다. 정책은 백엔드 결정 대기(아래 참고).

## 영향

- 참여자 화면에서 새 API를 붙일 때는 `shareKey` 경로·키를 쓰고, 개설자 화면은 `fundingId`를 쓴다. 두 키를 섞지 않는다.
- 공유 링크를 만드는 곳은 응답의 `shareKey`를 그대로 쓴다(`FundingDetailView`, `FundingOpenCompleteSheet`, `SurpriseReadySheet`, `SurpriseOpenSheet`, `FriendFundingItem`, `FundingCompleteContainer`, `shareMemberIntent`). 숫자 ID로 링크를 만들지 않는다.
- MSW 목 공유 키는 `src/mocks/mockShareKey.ts`의 `mock-share-key-{id}`이다.
- **미결:**
  - 구 숫자 ID 링크 정책(차단/리다이렉트)은 백엔드 결정 대기.
  - 선물 인증 완료 후 공유(`GiftVerificationTargetResponse`)와 친구 위시 '같이 보태기'(`FriendWishResponse`)는 응답에 `shareKey`가 없어 숫자 ID 링크가 남아 있다. 필드가 오면 교체한다.
  - 공유 상세 응답 스키마는 Swagger에 이름 없는 인라인이라 확인하지 못했다.
- 관련: [funding_detail_route_split.md](funding_detail_route_split.md), [server_component_auth_scope.md](server_component_auth_scope.md)
