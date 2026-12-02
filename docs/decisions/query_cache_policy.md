# 결정: 쿼리 캐시 시간은 변경 원인과 stale 비용으로 3등급을 나누고, 전역 기본값은 두지 않는다

> 작성일: 2026-12-02

## 맥락

이슈 #314. `src/lib/queryClient.ts`에 기본 `staleTime`이 없어 대부분의 쿼리가 화면에 들어올 때마다 다시 요청했다. 값을 지정한 쿼리도 60초·Infinity처럼 각자 감으로 정해 기준이 없었다. 캐시를 늘리면 오래된 값이 보일 수 있어, 쿼리마다 "무엇이 이 값을 바꾸는가"를 먼저 판단해야 한다.

## 결정

`src/constants/queryCache.ts`의 `QUERY_CACHE` 등급 상수(STATIC·SEMI_STATIC·DYNAMIC)를 쿼리 훅에서 펼쳐 쓴다. 전역 기본값은 두지 않아 새 쿼리가 의도 없이 캐시되지 않는다. 달성률·입금 대기처럼 틀리면 안 되는 값은 등급 없이 `staleTime` 0과 `refetchInterval`로 갱신한다.

등급은 "이 값을 누가 바꾸는가(본인 mutation / 타인·시간 경과)"와 "낡은 값이 금액·마감 판단에 영향을 주는가" 두 질문으로 고른다. 등급표와 쿼리별 분류는 살아있는 참고표라 [query_cache.md](../query_cache.md)에 둔다.

## 근거

- 요청 수를 줄이되, 값이 틀렸을 때 비용이 큰 쿼리(달성률·입금 대기)는 건드리지 않는다.
- 위시·친구·홈 카드는 `status`·마감·달성률이 타인이나 시간으로 바뀌어 5분은 위험하다. 이 쿼리들은 60초로 묶고, 뒤로가기·시트 재오픈처럼 짧은 간격의 재요청만 줄인다.
- 등급 수치(5분·60초)는 실서버 갱신 주기를 측정한 값이 아니라 위 두 질문에서 정한 값이다. 근거가 되는 사용 패턴 데이터는 없다.
- 트레이드오프: DYNAMIC 쿼리는 최대 60초 낡은 값이 보일 수 있다.

## 버린 대안

- **전역 `staleTime` 기본값**: 새 쿼리가 모르는 사이에 캐시되고, 폴링·마감 재조회를 쓰는 쿼리마다 0으로 되돌려야 한다.
- **측정으로 이득이 확인된 쿼리에만 적용**: 안전하지만 범위가 좁고 기준이 문서로만 남는다.
- **위시·친구를 SEMI_STATIC(5분)**: 위시 `status`가 펀딩 마감 시각으로 바뀌는 것을 mutation이 알려 주지 않아 낡은 상태가 5분 보일 수 있다.

## 영향

- 새 쿼리는 [query_cache.md](../query_cache.md)의 두 질문으로 등급을 고르고 `...QUERY_CACHE.{등급}`과 이유 한 줄 주석을 남긴다. 실시간이면 `staleTime`을 지정하지 않는다.
- 새 mutation은 [tanstack_query.md](../../.claude/rules/tanstack_query.md)의 무효화 기준을 따른다. 무효화가 빠지면 이 등급 시간만큼 낡은 값이 보인다.
- 구현: `src/constants/queryCache.ts`, `src/hooks/queries/**`
- 관련: [funding_progress_polling.md](funding_progress_polling.md), [추천 상품 staleTime 보류](../troubleShootings/recommended_product_stale_time_hold.md)
