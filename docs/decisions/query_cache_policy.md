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
- 등급 수치(5분·60초)는 실서버 갱신 주기를 측정한 값이 아니라 위 두 질문에서 정한 값이다. 서비스 사용자가 거의 없어 API 요청 간격 같은 사용 패턴 데이터를 얻을 수 없었다.
- 트레이드오프: DYNAMIC 쿼리는 최대 60초 낡은 값이 보일 수 있다. 새로고침하면 메모리의 쿼리 캐시가 사라져 바로 새 값을 받는다.

### DYNAMIC 60초를 유지한 이유 (이슈 #354, 2026-12-24)

- 알림을 받고 바로 확인하는 상황(친구가 마지막 금액을 채운 뒤 개설자에게 연락)을 쿼리별로 따져 봤다. 1분 어긋남이 눈에 띄는 건 홈 펀딩 카드의 달성률뿐이다. 이것도 새로고침하면 바로 풀리고, 카드를 열면 실시간인 펀딩 상세가 바로 바로잡는다. 친구 목록·마감 펀딩 목록·롤링페이퍼 등은 1분 낡아도 금액·마감 판단에 영향이 없다.
- 더 짧은 시간을 실측으로 비교했다. 같은 16단계 흐름에서 화면 사이를 10초씩 쉬면 전체 요청이 현재 60초 21건, DYNAMIC 20초 33건(+57%), 홈 펀딩 카드만 실시간 28건(+33%)이었다. 30초씩 쉬면 세 설정이 52·54·54건으로 같았다. 낡음을 줄이는 이득에 비해 요청 증가가 커서 값을 바꾸지 않았다. 표와 측정 조건은 [query_cache_strategy.md](../troubleShootings/query_cache_strategy.md)의 「재측정」에 있다.

### SEMI_STATIC 5분을 둔 이유

- 이 등급 쿼리를 바꾸는 mutation이 모두 반영하는지 코드로 확인했다(2026-12-24). 대표 계좌는 수정 mutation이 `setQueryData`(응답이 비면 무효화)로, 홈 위시 카드는 위시 담기·삭제·펀딩 개설이 같은 키를 무효화하고 펀딩 종료·상품 변경은 `["wishes"]` 접두사 무효화에 함께 걸려서, 보낸 감사카드는 수정 mutation이 `setQueryData`로 반영한다. 무효화는 `staleTime`을 무시하므로 5분은 낡음 허용치가 아니라 무효화가 빠졌을 때의 안전망이다.
- `payoutAccountService`의 `createPayoutAccount`·`setDefaultPayoutAccount`는 호출하는 훅이 아직 없다. 훅을 만들면 `payoutAccountsQueryKey` 무효화를 함께 넣는다.

### 참고 자료와 한계

- Fastly 「Lifetime and revalidation」(<https://www.fastly.com/documentation/guides/concepts/cache/stale/>, 열람 2026-12-24)은 CDN 캐시 설정 예시로 `Cache-Control: max-age=300, stale-while-revalidate=60`처럼 5분·60초 규모의 값을 든다. 다만 이 값은 설명용 예시이고 문서는 값을 어떻게 고르라는 안내나 권장값을 주지 않는다.
- 한계: 이 문서는 CDN 캐시 설정을 설명하는 공식 예시라 클라이언트 쿼리 캐시인 우리 서비스에 완전히 적절하다고는 말할 수 없다. Fastly의 60초는 신선 시간(`max-age`)이 끝난 뒤 낡은 값을 추가로 쓸 수 있는 창이고, 우리 60초는 새 값으로 보는 시간이라 역할도 다르다. 사용자가 거의 없어 유의미한 요청 간격을 확인할 수 없어 값의 크기를 가늠하는 참고로만 썼고, 5분·60초는 이 문서에서 유도하지 않았다.
- 미확인: 위시 `status`가 펀딩 마감 시각이 지나면 바뀌는지는 위 근거와 어긋난다. `HomeWishTab`의 주석은 "FUNDING status는 마감한 펀딩도 포함한다(완료·취소 전까지)"라고 적었다. 백엔드 확인이 필요하다.

## 버린 대안

- **전역 `staleTime` 기본값**: 새 쿼리가 모르는 사이에 캐시되고, 폴링·마감 재조회를 쓰는 쿼리마다 0으로 되돌려야 한다.
- **측정으로 이득이 확인된 쿼리에만 적용**: 안전하지만 범위가 좁고 기준이 문서로만 남는다.
- **위시·친구를 SEMI_STATIC(5분)**: 위시 `status`가 펀딩 마감 시각으로 바뀌는 것을 mutation이 알려 주지 않아 낡은 상태가 5분 보일 수 있다.

## 영향

- 새 쿼리는 [query_cache.md](../query_cache.md)의 두 질문으로 등급을 고르고 `...QUERY_CACHE.{등급}`과 이유 한 줄 주석을 남긴다. 실시간이면 `staleTime`을 지정하지 않는다.
- 새 mutation은 [tanstack_query.md](../../.claude/rules/tanstack_query.md)의 무효화 기준을 따른다. 무효화가 빠지면 이 등급 시간만큼 낡은 값이 보인다.
- 구현: `src/constants/queryCache.ts`, `src/hooks/queries/**`
- 관련: [funding_progress_polling.md](funding_progress_polling.md), [추천 상품 staleTime 보류](../troubleShootings/recommended_product_stale_time_hold.md)
