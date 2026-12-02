# 받은 서프라이즈 상세는 `/surprised/[fundingId]` 별도 경로로 둔다

> 작성일: 2026-11-22

## 맥락

마감된 펀딩 목록의 「내가 받았어요」(`RECEIVED`) 행은 [closed_funding_navigation_by_relationship.md](closed_funding_navigation_by_relationship.md)에서 클릭을 막아 뒀다. `/funding/[fundingId]`가 개설자 전용 `GET .../management`만 호출해 받는 사람에게는 에러 화면이 되기 때문이다. 받는 사람용 `GET /api/fundings/{id}/surprise`는 service 함수만 있었다.

## 결정

- 받는 사람 상세는 `/(afterLogin)/surprised/[fundingId]`로 만든다. `/funding/[fundingId]`에 역할 분기를 넣지 않는다.
- 이 화면은 `GET .../surprise`만 호출한다. `POST .../surprise/open`(열기)은 홈 공개 카드의 몫이다.
- 목록 행은 `RECEIVED`이면서 `fundingType === "SURPRISE"`일 때만 이 경로로 보낸다. `PARTICIPATED`는 그대로 비클릭이다.
- 공개 전(403 `FUNDING_046`)은 기존 `FundingLockedView`로 안내한다.

## 근거

- [funding_detail_route_split.md](funding_detail_route_split.md)의 "라우트는 인증·역할 경계로 나눈다"를 따른다. 받는 사람은 쓰는 API와 화면 내용이 개설자와 다르다.
- 서버에 "보는 사람 역할" 필드가 없어 `/funding/[id]`에서 합치면 `management` 호출 실패로 역할을 추측해야 한다.

## 버린 대안

- `/funding/[fundingId]`에서 역할 분기: 위 근거.
- 이 화면 진입 시 `open` 자동 호출: 홈 카드와 역할이 겹치고, 열기 상태 변경이 조회 화면에 숨는다.

## 영향

- `src/proxy.ts` matcher에 `/surprised/:path*`를 추가했다.
- `RECEIVED`는 서프라이즈 받는 사람만 가리킨다. BE 확인(2026-12-02, `develop` 3a9b356): `FundingArchiveService`가 `recipientId == userId`일 때만 `RECEIVED`를 주고, `recipientId`는 서프라이즈에만 값이 있다(생일 펀딩은 null, 자기 자신에게 여는 것도 금지). `fundingType`으로 한 번 더 거르는 검사는 방어용 중복이다.
- '롤링페이퍼 보기' 버튼은 롤링페이퍼를 연다. 화면 제목·문구·구성은 디자인팀이 현재 구현으로 확정했고, 감사카드 발송 액션과 열기 전(`openedAt: null`) 진입 안내는 두지 않는다(이슈 #318).
