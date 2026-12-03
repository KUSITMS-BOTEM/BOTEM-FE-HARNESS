# 비로그인 친구 프로필(FRND-PG-005) 후속 작업

## 배경

공유 링크(`/@{wishProfileKey}`)로 들어온 비로그인 사용자용 친구 프로필은 API 연동까지 마쳤다. 카카오 버튼으로 로그인하면 이 화면으로 돌아와 친구를 맺고 `/friends/{userId}`로 간다. 아래는 남은 일이다.

## 할 일

- **「나도 위시 만들기」로 가입하면 친구가 맺어지지 않는다.** 이 버튼은 `/`로만 보내서 로그인 뒤 돌아올 주소가 없다. Figma 메모대로 `/`로 이동하면 카카오 버튼도 한 번 더 눌러야 하므로, 바로 카카오 로그인을 시작할지 기획에 확인한 뒤 함께 처리한다. 서버는 온보딩 완료 여부를 확인하지 않아 신규 가입자도 로그인 직후 `POST /api/friends`를 호출할 수 있다.
- **카톡 공유 미리보기(OG)**: `page.tsx`에 `generateMetadata`를 추가해 공개 프로필(`GET /api/wish-profiles/{wishProfileKey}`)을 서버에서 조회해 만든다. `/share/[shareKey]`에 같은 구현이 있다.
- **운영 `WISH_PROFILE_BASE_URL` 확인**: FE 도메인과 같은지 BE에 확인한다. 서버 기본값은 `https://botem.me`라, FE 배포 도메인과 다르면 링크가 FE 라우트로 오지 않는다.

## 지켜야 할 결정 (2026-11-18, BE 협의)

- **식별자는 userId가 아니라 공유 키(`wishProfileKey`)다.** userId는 순서대로 증가해 추측이 가능하므로, 임의의 사용자와 친구를 맺지 못하도록 BE가 키로만 받는다.
- **친구 맺기는 로그인 직후 FE가 `POST /api/friends`를 호출한다.** 카카오 로그인 API에 초대자를 섞지 않는다. 섞으면 친구 맺기가 실패했을 때 로그인 처리가 애매해지고, 이미 로그인한 사용자는 어차피 따로 처리해야 하기 때문이다.

## 관련 코드

- [GuestFriendProfileContainer.tsx](../../src/widgets/friend/GuestFriendProfileContainer.tsx)
- [share/profile/[wishProfileKey]/page.tsx](../../src/app/share/profile/[wishProfileKey]/page.tsx)
- [share/[shareKey]/page.tsx](../../src/app/share/[shareKey]/page.tsx) (OG 참고)
