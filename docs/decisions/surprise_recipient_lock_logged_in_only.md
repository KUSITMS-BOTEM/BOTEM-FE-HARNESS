# 서프라이즈 대상자 잠금은 로그인한 대상자만 막는다 (localStorage 힌트 불채택)

> 작성일: 2026-11-18

## 맥락

서프라이즈 펀딩의 당사자(받는 사람)가 공유 링크 `/share/[fundingId]`로 들어오면 펀딩 내용 대신 잠금 화면(`FundingLockedView`)을 보여줘야 한다. 그런데 비로그인 상태에서는 방문자가 당사자인지 알 방법이 없다. 로그인했던 브라우저를 기억해 비로그인이어도 막는 방안(localStorage 힌트)이 후보로 나왔다.

제약:

- `/share/[fundingId]`는 서버 컴포넌트 + 공개 GET만 가능하다 ([server_component_auth_scope.md](server_component_auth_scope.md)). 방문자가 누구인지는 인증된 호출로만 알 수 있다.
- 서버(proxy)가 아는 건 `isLoggedIn` 쿠키(boolean)뿐이다. 누구인지는 모른다.
- 라우트를 인증 경계로 나눈다는 결정 ([funding_detail_route_split.md](funding_detail_route_split.md)).

## 결정

- **로그인한 당사자만 막는다. 비로그인 방문자는 막지 않는다.** 비로그인은 일반 펀딩 화면(guest)이 보인다.
- `src/proxy.ts`가 로그인 상태로 `/share/[fundingId]`에 들어오면 `/funding/[fundingId]`로 리다이렉트한다. 기존 `/share/profile/[userId]` → `/friends/[userId]` 패턴과 같다.
- `/funding/[fundingId]`(회원 경로)에서 펀딩 조회 응답의 viewer 역할로 화면을 정한다: 당사자 → 잠금 화면, 개설자 → 서프라이즈 상세, 그 외 → guest 화면.
- localStorage 등 클라이언트 저장소에 "당사자였다" 힌트를 남기지 않는다.

## 근거

- 카카오톡 링크는 인앱 브라우저로 열리는 경우가 많아 Safari·Chrome과 저장소가 분리된다. "로그인했던 브라우저로 열 때만 막는다"는 전제가 주요 유입에서 깨진다.
- 한 기기를 다른 사람이 쓰거나 로그아웃한 뒤 다른 사람이 열면 당사자가 아닌 사람이 잠금 화면을 본다(오탐).
- 힌트를 판정하려면 비로그인 공개 응답에 당사자 id가 필요하다. 서프라이즈의 정보를 오히려 노출한다.
- `isLoggedIn`·refreshToken 쿠키는 같은 브라우저에서 이미 유지되므로, 저장소 힌트가 추가로 막아 주는 경우가 거의 없다.
- 판정이 서버 리다이렉트와 인증된 API 응답에 있어 화면이 깜빡이지 않고 클라이언트 값 조작으로 우회되지 않는다.
- 개설자가 자기 `/share` 링크를 열 때 guest 화면이 보이던 한계([funding_detail_route_split.md](funding_detail_route_split.md) 「영향」)도 같이 풀린다.

## 버린 대안

- **localStorage에 로그인 정보·당사자 힌트 저장 후 비로그인에서도 차단** — 위 근거의 인앱 브라우저·오탐·정보 노출 문제.
- **서프라이즈 링크는 로그인을 필수로 요구** — 완전 차단이 가능하지만 비회원 가입 없이 열람하는 핵심 흐름과 충돌한다. 정책 결정이 필요한 별개 사안이라 이번에는 채택하지 않았다.

## 영향

- 비로그인 당사자는 서프라이즈 내용을 볼 수 있다. 이를 감수한다.
- 로그인 사용자의 `/share/[fundingId]`는 SSR·OG 대상이 아니다. OG는 크롤러(비로그인)가 보므로 영향 없다.
- 당사자 여부를 공개 조회가 아니라 회원 조회 응답에서 받아야 하므로 백엔드 확인 필요: viewer 역할(당사자·개설자·그 외)과 공개 시각 필드.
- 현재 `FundingDetailContainer`는 API가 없어 `friendId`가 있으면 개설자, 없으면 `MOCK_VIEWER_ROLE`(기본 guest)로 본다. 당사자 판정은 API 연동 시 붙인다.
- `/share/[fundingId]/complete`는 리다이렉트 대상이 아니다(matcher는 `/share/:fundingId` 한 단계만).
- 관련: [funding_detail_route_split.md](funding_detail_route_split.md), [server_component_auth_scope.md](server_component_auth_scope.md), `src/proxy.ts`, `src/widgets/funding/FundingDetailContainer.tsx`
