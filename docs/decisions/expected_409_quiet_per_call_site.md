# 결정: 정상 흐름인 409를 쿼리 훅이 아니라 호출부에서 조용히 처리한다

> 작성일: 2026-11-23
> 갱신일: 2026-12-03 — `quiet` 인자가 `quietCodes`(조용히 넘길 에러 코드 목록)로 바뀌었고, 409는 전역 `retry`가 재시도하지 않아 `retry: false`를 뺐다(이슈 #337). 아래 본문의 `quiet`는 결정 당시 이름이다

## 맥락

이슈 #210. 조기 마감한 펀딩 상세에서 `GET /fundings/{id}/result`가 `FUNDING_005`(409, 아직 결과를 열 수 없음)를 주는데, 전역 에러 Dialog가 "일시적인 오류"로 띄웠다. 같은 `useFundingResultQuery`를 결과·공개 연출·선물 변경 화면도 쓰는데, 그쪽에서는 실패를 사용자에게 알려야 한다.

## 결정

훅에 `quiet` 인자를 두고, 409가 정상 흐름인 호출부(펀딩 상세)만 `quiet=true`로 불러 `skipGlobalError`와 `retry: false`를 켠다. 훅 기본값은 현행(전역 안내)을 유지한다.

## 근거

- 같은 에러라도 화면마다 "에러냐 상태냐"가 다르다. 판단은 화면 맥락을 아는 호출부가 한다.
- 의도적으로 에러를 삼키는 지점이 호출부에 드러나 코드 리뷰에서 찾기 쉽다.
- 트레이드오프: 호출부가 늘면 `quiet` 호출이 흩어진다.

## 버린 대안

- `useFundingResultQuery` 자체에 `skipGlobalError`: 다른 화면의 실제 실패 안내까지 사라진다.
- `FUNDING_005`를 `errorMessages.ts`에서 `action: "none"`으로 등록: 전역 처리라 같은 문제가 남고, 코드별 의미가 화면마다 다를 수 있다. 다만 `FUNDING_049`(입금 미확인)처럼 호출 화면이 직접 Dialog를 띄우는 코드는 `inline`으로 등록해 중복 노출을 막았다([global_error_message_mapping.md](global_error_message_mapping.md)).

## 영향

- 정상 흐름인 4xx를 받는 새 화면은 훅을 고치지 말고 호출부에서 `quietCodes`(또는 `meta.skipGlobalError`)를 쓴다.
- 구현: `src/hooks/queries/funding/useFundingResultQuery.ts`, `src/widgets/funding/FundingDetailContainer.tsx`
- 관련 트러블슈팅: [home_error_dialog_loop.md](../troubleShootings/home_error_dialog_loop.md)
