---
description: 성능·최적화 규칙 (평가 항목 — 지연 로딩·리렌더·캐싱·측정 기반 개선)
paths:
  - "src/**/*.tsx"
  - "src/hooks/**/*.ts"
  - "next.config.*"
---

# Performance

큐시즘 평가 「성능 및 최적화 15%」 대응. 핵심은 **최적화를 했다는 것보다 측정하고 그 결과로 개선했다는 증거**다. 추측으로 `memo`를 뿌리지 않는다.

## 초기 로딩

- 서버 컴포넌트를 기본으로 하고 `"use client"`는 상호작용이 필요한 가장 작은 경계에만 둔다.
- 첫 화면에 필요 없는 무거운 UI(모달·바텀시트·피커·애니메이션·차트)는 `next/dynamic`으로 지연 로딩한다.
- 이미지는 `next/image`([code_style.md](code_style.md) 「이미지」). 첫 화면 LCP 이미지는 `loading="eager"` + `fetchPriority="high"`(Next 16에서 `priority`는 deprecated), 크기가 가변이면 `sizes`를 준다.
- 큰 라이브러리를 새로 import하기 전에 번들 영향을 확인한다(트리 셰이킹되는 named import 우선).

## 리렌더

- `memo`/`useMemo`/`useCallback`은 **React DevTools Profiler로 불필요한 리렌더를 확인한 뒤에만** 쓴다. 근거 없는 선제 적용 금지(Simplicity First).
- 리스트는 안정적인 `key`(id)를 쓰고 index key를 피한다. 렌더 중 매번 새 객체·함수를 만들어 자식 props로 내리는 패턴은 리렌더가 확인된 경우에만 손본다.
- 전역 상태(Zustand)는 selector로 필요한 값만 구독한다.

## 요청·캐싱 (TanStack Query)

- 자주 안 바뀌는 데이터는 `staleTime`을 둬 불필요한 재요청을 줄인다. 값은 데이터 성격에 맞춰 정하고 이유를 한 줄로 남긴다.
  - 등급(STATIC/SEMI_STATIC/DYNAMIC)과 고르는 기준은 [query_cache_policy.md](../../docs/decisions/query_cache_policy.md). `...QUERY_CACHE.{등급}`으로 쓴다.
- 다음 화면에서 쓸 데이터는 `prefetchQuery` 또는 mutation 성공 시 `setQueryData`로 캐시를 채워 스켈레톤 깜빡임을 없앤다. 사례: [wish_add_cache_prefill.md](../../docs/troubleShootings/wish_add_cache_prefill.md).
- 같은 데이터를 여러 곳에서 쓰면 같은 `queryKey`로 공유한다. 중복 요청을 만들지 않는다.

## 측정 → 개선 → 기록

화면 단위 최적화 작업은 `/perf` 스킬로 한다. 로컬 측정 절차와 증상별 기법 목록(`.claude/skills/perf/techniques.md`)이 거기 있다.

1. **측정**: Lighthouse(`lighthouserc.json`·로그인 뒤 페이지는 `lighthouserc.mock.json`(MSW 빌드라 전후 비교용), CI `lighthouse.yml`), 번들(`next build` 출력·분석기), React DevTools Profiler. 개선 전 수치를 먼저 남긴다.
2. **개선**: 위 기법 중 측정으로 확인된 병목에만 적용한다.
3. **기록**: 개선 후 같은 도구로 다시 측정해 [troubleShootings/](../../docs/troubleShootings/README.md)에 `문제 → 과정 → 해결 → 전후 수치(+측정 도구)`로 남긴다. 측정하지 않았다면 수치를 지어내지 말고 `미측정`과 측정 방법을 적는다.
