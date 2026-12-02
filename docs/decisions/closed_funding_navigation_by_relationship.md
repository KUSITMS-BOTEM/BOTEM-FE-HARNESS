# 마감된 펀딩 목록은 관계(relationship)에 따라 이동을 나눈다

> 작성일: 2026-11-22

## 맥락

마감된 펀딩 시트의 행을 눌렀을 때 `funding/[fundingId]` 상세로 보내고, 마감된 펀딩이면 상세에서 ProfileBox를 빼고 '롤링페이퍼 보기' 버튼을 띄우기로 했다. 그런데 Swagger를 다시 보니 `GET /api/users/me/fundings/closed`가 개설한 펀딩뿐 아니라 받은 것·참여한 것도 내려주고(`relationship`: `OPENED` / `RECEIVED` / `PARTICIPATED`), 응답 구조(`years[].fundings[]`, `tabCounts`)와 필드도 기존 FE 타입과 달랐다. 또한 상세 화면이 쓰는 API는 대상이 제한돼 있다.

- `GET /api/fundings/{id}/management`: 개설자만 호출 가능
- 참여자용 상세: `shareKey`로만 조회. 목록 카드에는 `shareKey`가 없다
- 받는 사람용 `GET /api/fundings/{id}/surprise`: service 함수만 있고 화면에 연결된 곳이 없다

## 결정

- 목록 연동을 새 Swagger 스펙(`years`·`relationship`·`fundingType`·`rollingPaperCount`·`representativeMessage`)에 맞춘다.
- 행 클릭은 `relationship`으로 나눈다.
  - `OPENED`: `funding/[fundingId]`로 이동
  - `RECEIVED`·`PARTICIPATED`: chevron을 없애고 클릭할 수 없게 둔다
- 상세에서는 `managementState === "CLOSED"`를 마감으로 보고, 개설자 화면에서 ProfileBox를 빼고 하단에 '롤링페이퍼 보기' 버튼을 둔다. 단 개설한 서프라이즈(`type: SURPRISE`)는 ProfileBox를 그대로 두고 롤링페이퍼 버튼을 띄우지 않는다.
- 생일 펀딩의 '롤링페이퍼 보기'는 롤링페이퍼 공개 전에는 비활성으로 두고, 공개되면 활성화한다. 클릭 동작은 다른 브랜치에서 작업한다.
- `variant`는 상세 응답의 `type`으로 정한다(`BIRTHDAY`는 `owner`, `SURPRISE`는 `surprise`). 개설 직후 `friendId`로 들어온 경우는 기존대로 `surprise`다.
- 롤링페이퍼 공개 여부는 마감된 생일 펀딩에서만 결과 조회(`GET /api/fundings/{id}/result`)의 `resultOpenedAt`으로 판단한다. 관리 상세에는 공개 여부 값이 없다.

## 근거

- 목록의 `fundingId`만으로 열 수 있는 화면은 개설자 상세뿐이다. 다른 관계는 호출할 API나 필요한 키가 없어 억지로 열면 에러 화면이 된다.
- `PARTICIPATED`를 share로 보내지 못하는 이유는 "마감이라 막혀서"가 아니다. share 페이지는 마감된 펀딩도 보여주며(404는 없는·취소된 펀딩뿐), 목록에 `shareKey`가 없어서 보낼 수 없을 뿐이다.
- 마감 판정을 상세 응답의 `managementState`로 하면 URL 쿼리나 목록에서 넘겨주는 값에 의존하지 않아 새로고침·직접 진입에도 같은 결과가 나온다. 단 `CLOSED`가 마감 전 결과 선공개(`/result`)까지 포함하는지는 백엔드 확인이 필요하다.
- 감수하는 트레이드오프: 받은 서프라이즈와 참여한 펀딩은 목록에 보이지만 눌러도 열리지 않는다.

## 버린 대안

- `RECEIVED`도 상세로 보내기: 개설자용 API가 실패하고, 받는 사람 상세 연동이 별도 작업이라 범위가 커진다. 이후 서프라이즈 `RECEIVED`는 `/surprised/{fundingId}`로 연결했다(→ [received_surprise_detail_route.md](received_surprise_detail_route.md)).
- `PARTICIPATED`를 share로 보내기: 목록에 `shareKey`가 없다. 백엔드가 추가하면 다시 검토한다.
- 목록의 `type`·`relationship`을 쿼리로 넘겨 상세 분기에 쓰기: 직접 진입과 새로고침에서 값이 사라지고, URL로 우회할 수 있다.

## 영향

- `ClosedFundingList`는 `relationship`이 `OPENED`인 행만 링크로 만든다. 나머지 행은 chevron 없이 클릭을 막는다.
- 마감 상세 분기는 상세 응답 기준으로 한다. 분기 값을 URL에 싣지 않는다.
- 관련 문서: [received_surprise_detail_route.md](received_surprise_detail_route.md), [funding_detail_route_split.md](funding_detail_route_split.md)
