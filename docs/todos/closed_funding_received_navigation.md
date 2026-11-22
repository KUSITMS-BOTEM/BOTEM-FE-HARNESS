# 마감된 펀딩 목록의 「내가 받았어요」(RECEIVED) 행 이동 연결

## 배경

마감된 펀딩 목록(`GET /api/users/me/fundings/closed`)은 `relationship`이 `OPENED` / `RECEIVED` / `PARTICIPATED`인 항목을 함께 내려준다. 이번 작업(이슈 #207)에서는 `OPENED`만 `funding/[fundingId]`로 이동시키고, `RECEIVED`는 이동 대상 화면이 준비되지 않아 chevron을 없애고 클릭할 수 없게 뒀다.

받는 사람이 `funding/[fundingId]`로 들어오면 두 가지가 막힌다.

- 상세 컨테이너의 역할이 `MOCK_VIEWER_ROLE` 하드코딩이다. `recipient`면 잠금 화면만 나온다.
- 개설자용 `GET /api/fundings/{id}/management`는 개설자만 호출할 수 있어 받는 사람에게는 실패한다.

## 할 일

- 받는 사람용 조회(`fundingService.getSurprise`, `GET /api/fundings/{id}/surprise`)를 훅으로 만들어 상세 화면에 연결한다. 지금은 service 함수만 있고 쓰는 곳이 없다. 이 API는 공개 시각 이후, 주최자가 선물 준비를 마친 뒤에만 열린다(그 전에는 `FUNDING_046` 403).
- 상세 컨테이너의 역할 판정을 서버 값으로 바꾼다 (기존 `TODO(API)`와 같은 건).
- 받는 사람 화면에 '롤링페이퍼 보기' 버튼을 띄운다 (롤링페이퍼 조회는 `GET /api/fundings/{id}/rolling-paper`, 클릭 동작은 다른 브랜치에서 작업).
- `ClosedFundingList`에서 `RECEIVED` 행을 `funding/[fundingId]` 링크로 연결하고 chevron을 되살린다.

## 같이 확인할 것

- 받는 사람 상세에서 공개 전 접근(403)을 어떻게 안내할지.
- `RECEIVED`가 서프라이즈 받는 사람만 가리키는지(생일 펀딩의 개설자는 `OPENED`로 보임). Swagger에 명시가 없어 백엔드 확인이 필요하다.

## 관련 코드

- [ClosedFundingList.tsx](../../src/widgets/funding/ClosedFundingList.tsx)
- [FundingDetailContainer.tsx](../../src/widgets/funding/FundingDetailContainer.tsx)
- [fundingService.ts](../../src/apis/funding/fundingService.ts)
- [closed_funding_navigation_by_relationship.md](../decisions/closed_funding_navigation_by_relationship.md)
