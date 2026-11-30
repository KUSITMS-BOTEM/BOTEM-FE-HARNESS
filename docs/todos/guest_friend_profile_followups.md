# 비로그인 친구 프로필(FRND-PG-005) 후속 작업

## 배경

`ui/144-friend-profile-guest`에서 공유 링크로 들어온 비로그인 사용자용 친구 프로필을 MSW 기준 UI로 먼저 구현했다(임시 라우트 `/share/profile/[userId]`, 임시 API `GET /api/friends/{userId}/public`). 이후 BE와 아래 내용을 정했고, API 연동은 다음 작업에서 진행한다.

## 결정 사항 (2026-11-18, BE 협의)

- **식별자는 userId가 아니라 공유 키(`wishProfileKey`)다.** userId는 순서대로 증가해 추측이 가능하므로, 임의의 사용자와 친구를 맺지 못하도록 BE가 키로만 받는다.
- **프로필 링크 형식은 `{base-url}/@{wishProfileKey}`다.** 내 프로필 응답(`GET /api/users/me/profile`)의 `wishProfileUrl`이 이 값이다.
- **친구 맺기는 로그인 직후 FE가 기존 `POST /api/friends`를 호출한다.** 카카오 로그인 API에 초대자를 섞지 않는다. 섞으면 친구 맺기가 실패했을 때 로그인 처리가 애매해지고, 이미 로그인한 사용자는 어차피 따로 처리해야 하기 때문이다.
- **공개 프로필 조회 API는 BE가 새로 만든다.** 예상 형태는 `GET /api/wish-profiles/{wishProfileKey}`(비로그인 허용)이고, 위시는 내용 없이 `wishCount`만 내려준다.

## 확인된 API 스펙 (Swagger `addFriend`)

```
POST /api/friends
{ "wishProfileKey": "8f0c6d779fae47f3a979302f2782d20f" }
```

- 성공: `{ success: true, data: null }`. **응답에 친구 userId가 없다.**
- 이미 친구이거나 내 위시 프로필이면 아무것도 하지 않고 성공을 응답한다. 동시에 요청이 와도 친구 관계가 중복으로 생기지 않는다.
- 404 `FRIEND_001`: 키 주인이 없거나 탈퇴함 / 400: 요청 값 오류 / 401: 인증 실패
- 서버는 온보딩 완료 여부를 확인하지 않아서, 신규 가입자도 로그인 직후 바로 호출할 수 있다.

## 할 일

### 1. 라우트를 `/@{key}`로 변경 (완료)

`next.config`의 `rewrites`가 `/@{key}`를 `/share/profile/{key}`로 연결하고, proxy의 리다이렉트는 없앴다. 아래는 당시 계획이다.

- App Router에서 `@`로 시작하는 폴더는 parallel route 슬롯이라 `app/@[key]`처럼 만들 수 없다. `/@:key` 요청을 내부 페이지로 rewrite한다(`next.config`의 `rewrites` 또는 `src/proxy.ts`).
- 지금 만든 `src/app/share/profile/[userId]`, `src/proxy.ts`의 경로 매칭, 관련 테스트를 키 기준으로 바꾼다.
- 로그인 사용자를 `/friends/{userId}`로 보내던 proxy 리다이렉트는 키로는 만들 수 없으니 제거하고, 아래 3번 흐름으로 대체한다.

### 2. 공개 프로필 조회 API 연동 (완료, 2026-11-20)

- `GET /api/wish-profiles/{wishProfileKey}`로 교체했다. 응답은 친구 프로필과 같은 `FriendProfileResponse`(`wishesVisible`·`wishCount`·`wishes` 포함)라 `GuestFriendProfileResponse` 타입은 없앴다.
- 서비스는 `wishProfileService.getWishProfile`(`src/apis/wish-profile/`), 훅은 `useWishProfileQuery`·`wishProfileQueryKey`(`src/hooks/queries/wish-profile/`), MSW는 `friendService.msw.ts`의 `wish-profiles` 핸들러다.
- 키가 틀렸거나 탈퇴한 사용자면 404(`FRIEND_003`)가 오고 기존 에러 화면을 보여준다.

### 3. 친구 맺기 흐름 구현 (완료, 남은 경로 1개)

`GuestFriendProfileContainer`가 아래 계획과 다르게 구현했다. 카카오 버튼은 돌아올 주소를 저장해 로그인(신규 회원은 온보딩 완료) 뒤 이 화면으로 돌아오고, 로그인 상태면 여기서 친구를 맺은 뒤 `/friends/{userId}`로 보낸다.

- **남은 일**: 「나도 위시 만들기」(→ `/`)로 가입하면 돌아올 주소가 없어 친구가 맺어지지 않는다. 아래 「그 밖의 남은 작업」의 기획 확인과 함께 처리한다.

아래는 당시 계획이다.

1. `/@{key}` 화면에 들어오는 즉시 키를 sessionStorage에 저장한다. 「카카오로 시작하기」와 「나도 위시 만들기」(→ `/`) 두 경로로 로그인하므로, 버튼을 누를 때가 아니라 페이지에 들어올 때 저장해야 둘 다 잡힌다.
   - `utils/auth/`에 `{domain}Storage.ts` 헬퍼로 둔다(`signupFlowStorage`와 같은 방식).
   - 저장 전에 키 형식(32자리 hex)을 확인한다.
   - sessionStorage는 같은 탭 안에서 이동하는 카카오 로그인 리다이렉트를 거쳐도 유지된다.
2. 로그인이 끝나면(또는 원래 로그인 상태였다면) 저장된 키로 `POST /api/friends`를 호출하고, 결과와 상관없이 키를 지운다(404도 조용히 넘김).
   - 호출 위치는 기존 회원과 신규 회원(온보딩 완료)이 모두 도착하는 `/home` 첫 진입 한 곳이 안전하다. 원래 로그인 상태였던 사용자도 키 저장 → `/home` 이동으로 같은 길을 타게 한다.
   - 응답에 userId가 없으므로 친구 맺기 뒤에는 `/home`에 머문다(Figma 메모도 `/home`).
3. mutation 훅, MSW 핸들러, 테스트를 함께 추가한다.

## BE 확인 대기

BE 질문(생일 표시 여부, 로그인한 친구에게 위시를 보여줄지)에 대한 FE 답과 추가 요청이다. 보낸 뒤 답을 받으면 이 절을 갱신한다.

- [ ] 공개 조회 응답에 `birthday`, `birthdayDday` 포함 (Figma에 생일과 D-day가 있음)
- [ ] 공개 조회 응답에 진행중 펀딩 목록 `fundings` 포함. `GET /api/friends/{id}`의 `fundings`와 같은 형태면 FE 컴포넌트를 그대로 쓸 수 있다. 비로그인 화면의 핵심이 「로그인 없이 바로 보탤 수 있어요」라 필요하다
- [ ] 로그인한 친구에게는 공개 API로 위시를 보여주지 않는다. 친구 맺기 후 기존 친구 프로필 화면에서 보고, 서프라이즈 모금방도 거기서 연다
- [ ] (선택) `POST /api/friends` 응답에 친구 userId 추가. 있으면 친구 맺기 뒤 `/friends/{userId}`로 바로 보낼 수 있다
- [ ] 운영 `WISH_PROFILE_BASE_URL`이 FE 도메인과 같은지. 서버 기본값은 `https://botem.me`라, FE 배포 도메인과 다르면 링크가 FE 라우트로 오지 않는다
- [ ] 친구 목록(`GET /api/friends`)의 `FriendResponse`에 펀딩 상태 필드 추가. FRND-PG-001 Figma에 「펀딩 중」·「서프라이즈 펀딩중」 배지가 있어서, FE는 `fundingStatus: "NONE" | "FUNDING" | "SURPRISE_FUNDING"`(optional, `TODO(API)`)를 가정해 MSW로 구현해 두었다. 확정되면 이름·값을 맞춘다
- [x] `GET /api/friends/{friendId}`(친구 프로필 조회)가 Swagger에 없다 → `GET /api/friends/{friendId}/profile`로 추가돼 FE도 교체했다(2026-11-20)

## 그 밖의 남은 작업

- **잠금 위시 썸네일**: Figma의 잠금 썸네일(`Product Thumbnail / Type=Secret`)처럼 샘플 이미지(`src/assets/images/locked-thumbnail.png`, Figma 원본을 112px로 축소) 위에 흰색 70% + 배경 블러 + 자물쇠를 올렸다. 공개 API가 위시별 이미지를 내려주게 되면 `List`의 `thumbnailSrc`로 넘기면 샘플 대신 그 이미지에 블러가 걸린다.
- **「나도 위시 만들기」 동작 기획 확인**: Figma 메모대로 `/`로 이동해서 카카오 버튼을 한 번 더 눌러야 한다. 바로 카카오 로그인을 시작할지 기획에 확인한다.
- **카톡 공유 미리보기(OG)**: 공개 API가 생긴 뒤 page의 `generateMetadata`에서 서버 조회로 만든다(`/share/[fundingId]`와 같은 상황).
