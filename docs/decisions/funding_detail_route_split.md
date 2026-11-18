# 펀딩 상세 화면: 라우트는 인증 경계로 나누고 UI는 공통 컴포넌트로 공유

> 작성일: 2026-11-18

## 맥락

비회원이 보는 `/share/[fundingId]`, 펀딩 개설자(회원)가 보는 펀딩 상세, 서프라이즈 개설자(회원)가 보는 서프라이즈 상세는 화면이 거의 같다. 다른 건 일부 텍스트와 `BotemPopup` 문구뿐이다. 케이스마다 경로를 만들지, 전부 `/share/[fundingId]`에서 분기할지 정해야 했다.

제약:

- `server.ts`는 인증 없는 공개 GET만 가능하다 ([server_component_auth_scope.md](server_component_auth_scope.md)). 개설자·서프라이즈 여부는 인증이 있어야 알 수 있다.
- BOTEM-PLAN 요구: 비회원은 가입 없이 열람하고 카톡 OG 미리보기(진행률·상품 이미지)가 나와야 한다(06·07). 서프라이즈는 당사자 차단·생일 당일 공개가 필요하다(09).

## 결정

- **라우트는 인증 경계로 나눈다.**
  - `/share/[fundingId]` — 비회원. 서버 컴포넌트 + 공개 GET(OG·prefetch).
  - `/(afterLogin)/funding/[fundingId]` — 회원 중 개설자(펀딩·서프라이즈). 클라이언트 + `clientApi`.
- **화면은 하나로 공유한다.** `FundingShareContainer`에서 표시 부분을 `FundingDetailView`로 뽑고, `variant: "guest" | "host" | "surprise"`와 문구 맵 하나로 텍스트·`BotemPopup` 문구만 바꾼다. 컴포넌트 안에서 케이스별 `if` 분기를 늘리지 않는다.

## 근거

- 전부 `/share`에서 분기하면 개설자 판정이 클라이언트에서 뒤늦게 일어나 비회원 화면이 먼저 보였다가 바뀐다. `/share`는 `(afterLogin)` 레이아웃 밖이라 인증 가드도 없다.
- SSR·OG가 필요한 건 비회원 경로뿐이다. 회원 화면은 어차피 클라이언트 fetch라 라우트를 나눠도 잃는 게 없다.
- 서프라이즈 당사자 차단 판정을 회원 경로 한 곳에 모을 수 있다.
- 기존 `(afterLogin)/funding/[fundingId]/reveal`, `change-gift`와 같은 위치라 구조가 자연스럽다.
- 감수하는 것: 라우트가 2개라 데이터 로딩 코드는 각각 있다(비회원=서버 prefetch, 회원=클라이언트 훅). 표시 로직은 공유한다.

## 버린 대안

- **전부 `/share/[fundingId]`에서 분기** — 위의 깜빡임·가드 부재·당사자 판정이 공개 경로로 퍼지는 문제.
- **케이스마다 페이지와 컴포넌트를 완전 복제** — 차이가 문구뿐인데 보탬 플로우 시트 6개가 엮인 컨테이너를 3벌 유지해야 한다.

## 영향

- 개설자가 자기 `/share` 링크를 여는 경우: 클라이언트에서 로그인 여부를 못 읽으므로 guest 화면으로 둔다. 필요해지면 API 응답으로 `/funding/[id]`에 replace한다.
- 비회원이 서프라이즈 초대 링크를 받을 수 있으므로(09), 공개 조회 응답에 펀딩 type이 포함돼야 한다. 백엔드 확인 필요.
- 공개 범위(링크 소지자만/전체)는 05 문서에서 아직 미결이다.
- 관련: [server_component_auth_scope.md](server_component_auth_scope.md), `src/widgets/funding/FundingShareContainer.tsx`
