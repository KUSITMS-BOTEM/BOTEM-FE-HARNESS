# 결정: 펀딩 상세 달성률은 20초 폴링으로 갱신하고, 값이 있을 때의 통신 장애만 조용히 넘긴다

> 작성일: 2026-11-28

## 맥락

이슈 #252. 펀딩 상세에서 다른 사람이 보태거나 개설자가 확인한 달성률이 화면을 보는 동안 반영되지 않았다. 기획은 "보고 있는 사람 모두에게 반영"을 요구하지만 서버 푸시(WebSocket/SSE)는 아직 없다. 폴링을 붙이면 실패할 때마다 전역 에러 Dialog가 뜨고, 친구 화면은 화면 전체가 ErrorView로 바뀌는 문제가 있었다.

## 결정

- 친구 화면(`useFundingDetailQuery`)과 개설자 화면(`useFundingManagementQuery`) 모두 상세 화면에서만 `poll: true`로 20초마다 다시 받는다.
- 친구 화면은 진행 중이거나 확인 대기 %가 남아 있으면, 개설자 화면은 `NO_PARTICIPANTS`·`IN_PROGRESS`일 때만 폴링한다.
- `meta.quietRefetch`: 이미 값이 있고 에러가 `NETWORK_ERROR`·`INVALID_RESPONSE`일 때만 전역 안내를 생략한다. 두 훅에는 `poll`과 관계없이 항상 붙인다.

## 근거

- 서버 푸시 없이 지금 바로 기획 요구에 가까워진다. 부하는 화면을 연 사람 한 명당 20초에 1회 정도이고, 백그라운드 탭과 언마운트 때는 TanStack Query가 멈춘다.
- 개설자 화면은 본인의 확인·마감을 mutation이 캐시에 반영하므로, 친구가 보탤 수 있는 동안만 폴링하면 된다. 친구 화면은 마감 뒤에도 확인 대기가 확정되면 %가 바뀌어 대기분이 남아 있는 동안 계속 받는다.
- 일시적 통신 장애는 다음 폴링이 스스로 복구하므로 매번 Dialog를 띄울 이유가 없다. 인증 에러(만료 시 랜딩 이동)와 비즈니스 에러는 값이 있어도 반드시 안내해야 해서 코드 목록으로 좁혔다.
- 트레이드오프: mutation 뒤 재조회가 통신 장애로 실패하면 최대 20초 동안 이전 값이 보인다. 서버에는 이미 반영돼 있다.

## 버린 대안

- **폴링 요청만 골라 조용히 처리**: `QueryCache.onError`는 실패한 fetch가 interval인지 invalidate인지 알려주지 않는다. `setInterval`과 직접 fetch로 표시를 남기는 방식은 라이브러리 내부 동작에 기대 깨지기 쉽다.
- **`quietRefetch: poll`로 폴링 화면에만 켜기**: 같은 키를 폴링 없는 화면(선물 변경·인증 공유 시트 등)도 구독한다. `query.meta`는 마지막으로 옵션을 넣은 observer 기준이라, 같은 실패에도 안내 여부가 엇갈린다.
- **데이터가 있으면 모든 에러를 조용히 처리**: 로그인 만료 리다이렉트와 mutation 뒤 서버 거부 안내까지 사라진다.
- **WebSocket/SSE**: BE 지원이 없다. 동시 접속이 늘면 다시 검토한다.

## 영향

- 같은 데이터를 주기적으로 다시 받는 새 쿼리도 `meta.quietRefetch`를 쓰고, `poll`과 묶지 말고 키 단위로 항상 붙인다.
- 상세 화면의 에러 분기는 `isError && !data`처럼 값이 없을 때만 전체 에러 화면으로 바꾼다.
- 구현: `src/lib/queryClient.ts`, `src/hooks/queries/funding/useFundingDetailQuery.ts`, `src/hooks/queries/funding/useFundingManagementQuery.ts`, `src/widgets/funding/FundingDetailLoader.tsx`, `src/widgets/funding/FundingDetailContainer.tsx`
- 관련 결정: [global_error_message_mapping.md](global_error_message_mapping.md), [expected_409_quiet_per_call_site.md](expected_409_quiet_per_call_site.md)
