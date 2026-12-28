---
name: react-best-practices
description: React·Next.js 성능 규칙 모음(Vercel). 컴포넌트·페이지·데이터 조회 코드를 작성·리뷰·리팩터링하거나 성능 문제를 점검할 때 사용.
license: MIT
---

<!-- 출처: vercel-labs/agent-skills @ 18e8440 skills/react-best-practices/SKILL.md (MIT, © Vercel) · 보탬 적용 절 추가, 합본 제외 -->

# Vercel React 모범 사례

Vercel이 관리하는 React·Next.js 애플리케이션용 종합 성능 최적화 가이드다. 8개 분류에 걸친 67개 규칙을 담고 있으며, 자동 리팩터링과 코드 생성의 기준이 되도록 영향도 순으로 우선순위를 매겼다.

## 보탬 적용 (아래 규칙보다 우선)

- 프로젝트 규칙 [performance.md](../../rules/performance.md)가 우선한다. 측정 없이 최적화하지 않고, 성능 개선 작업은 `/perf`로 한다.
- 클라이언트 조회·중복 제거는 SWR이 아니라 TanStack Query다 → [tanstack_query.md](../../rules/tanstack_query.md)
- React Compiler를 쓴다(`next.config.ts`의 `reactCompiler: true`). `rerender-memo*`·`rerender-simple-expression-in-memo`·`rendering-hoist-jsx`의 수동 `memo`/`useMemo`/`useCallback`은 Profiler로 확인한 경우에만 적용한다.
- 예시의 `better-all`·`lru-cache` 같은 미설치 패키지는 규칙을 적용하려고 새로 추가하지 않는다.
- 라이브러리 API는 이 문서가 아니라 context7로 확인한다.

## 적용 시점

다음 경우에 이 지침을 참고한다.
- 새 React 컴포넌트나 Next.js 페이지를 작성할 때
- 데이터 조회를 구현할 때(클라이언트 또는 서버)
- 코드의 성능 문제를 리뷰할 때
- 기존 React/Next.js 코드를 리팩터링할 때
- 번들 크기나 로드 시간을 최적화할 때

## 우선순위별 규칙 분류

| 우선순위 | 분류 | 영향도 | 접두사 |
|----------|----------|--------|--------|
| 1 | 워터폴 제거 | CRITICAL | `async-` |
| 2 | 번들 크기 최적화 | CRITICAL | `bundle-` |
| 3 | 서버 측 성능 | HIGH | `server-` |
| 4 | 클라이언트 측 데이터 조회 | MEDIUM-HIGH | `client-` |
| 5 | 리렌더 최적화 | MEDIUM | `rerender-` |
| 6 | 렌더링 성능 | MEDIUM | `rendering-` |
| 7 | JavaScript 성능 | LOW-MEDIUM | `js-` |
| 8 | 고급 패턴 | LOW | `advanced-` |

## 빠른 참조

### 1. 워터폴 제거 (CRITICAL)

- `async-cheap-condition-before-await` - 플래그나 원격 값을 await하기 전에 비용이 싼 동기 조건을 먼저 확인한다
- `async-defer-await` - await를 실제로 사용하는 분기 안으로 옮긴다
- `async-parallel` - 독립적인 작업에는 Promise.all()을 사용한다
- `async-dependencies` - 부분 의존 관계에는 better-all을 사용한다
- `async-api-routes` - API 라우트에서 promise는 일찍 시작하고 await는 늦게 한다
- `async-suspense-boundaries` - Suspense로 콘텐츠를 스트리밍한다

### 2. 번들 크기 최적화 (CRITICAL)

- `bundle-barrel-imports` - 직접 import하고 barrel 파일을 피한다
- `bundle-analyzable-paths` - 번들과 추적 범위가 넓어지지 않도록 정적 분석이 가능한 import·파일 시스템 경로를 우선한다
- `bundle-dynamic-imports` - 무거운 컴포넌트에는 next/dynamic을 사용한다
- `bundle-defer-third-party` - 분석·로깅 도구는 hydration 이후에 로드한다
- `bundle-conditional` - 기능이 활성화될 때만 모듈을 로드한다
- `bundle-preload` - hover/focus 시 미리 로드해 체감 속도를 높인다

### 3. 서버 측 성능 (HIGH)

- `server-cache-react` - 요청 단위 중복 제거에 React.cache()를 사용한다
- `server-dedup-props` - RSC props의 중복 직렬화를 피한다
- `server-hoist-static-io` - 정적 I/O(폰트, 로고)를 모듈 수준으로 끌어올린다
- `server-no-shared-module-state` - RSC/SSR에서 모듈 수준의 가변 요청 상태를 피한다
- `server-serialization` - 클라이언트 컴포넌트에 넘기는 데이터를 최소화한다
- `server-parallel-fetching` - 조회가 병렬로 실행되도록 컴포넌트를 재구성한다
- `server-parallel-nested-fetching` - Promise.all 안에서 항목별로 중첩 조회를 연결한다
- `server-after-nonblocking` - 비차단 작업에는 after()를 사용한다

### 4. 클라이언트 측 데이터 조회 (MEDIUM-HIGH)

- `client-event-listeners` - 전역 이벤트 리스너의 중복을 제거한다
- `client-passive-event-listeners` - 스크롤에는 passive 리스너를 사용한다
- `client-localstorage-schema` - localStorage 데이터에 버전을 두고 최소화한다

### 5. 리렌더 최적화 (MEDIUM)

- `rerender-defer-reads` - 콜백에서만 쓰는 상태는 구독하지 않는다
- `rerender-memo` - 비용이 큰 작업은 memoized 컴포넌트로 분리한다
- `rerender-memo-with-default-value` - 원시값이 아닌 기본 props는 밖으로 끌어올린다
- `rerender-dependencies` - effect에는 원시값 의존성을 사용한다
- `rerender-derived-state` - 원본 값이 아니라 파생된 boolean을 구독한다
- `rerender-derived-state-no-effect` - 파생 상태는 effect가 아니라 렌더 중에 계산한다
- `rerender-functional-setstate` - 안정적인 콜백을 위해 함수형 setState를 사용한다
- `rerender-lazy-state-init` - 비용이 큰 값은 useState에 함수를 전달한다
- `rerender-simple-expression-in-memo` - 단순한 원시값에는 memo를 쓰지 않는다
- `rerender-split-combined-hooks` - 의존성이 서로 독립적인 훅은 분리한다
- `rerender-move-effect-to-event` - 상호작용 로직은 이벤트 핸들러에 둔다
- `rerender-transitions` - 급하지 않은 업데이트에는 startTransition을 사용한다
- `rerender-use-deferred-value` - 비용이 큰 렌더를 지연해 입력 반응성을 유지한다
- `rerender-use-ref-transient-values` - 자주 바뀌는 일시적인 값에는 ref를 사용한다
- `rerender-no-inline-components` - 컴포넌트 안에서 컴포넌트를 정의하지 않는다

### 6. 렌더링 성능 (MEDIUM)

- `rendering-animate-svg-wrapper` - SVG 요소가 아니라 감싸는 div를 애니메이션한다
- `rendering-content-visibility` - 긴 목록에는 content-visibility를 사용한다
- `rendering-hoist-jsx` - 정적 JSX는 컴포넌트 밖으로 추출한다
- `rendering-svg-precision` - SVG 좌표 정밀도를 낮춘다
- `rendering-hydration-no-flicker` - 클라이언트 전용 데이터에는 인라인 스크립트를 사용한다
- `rendering-hydration-suppress-warning` - 예상된 불일치 경고는 억제한다
- `rendering-activity` - 표시/숨김에는 Activity 컴포넌트를 사용한다
- `rendering-conditional-render` - 조건부 렌더링에는 &&가 아니라 삼항 연산자를 사용한다
- `rendering-usetransition-loading` - 로딩 상태에는 useTransition을 우선한다
- `rendering-resource-hints` - 미리 로드할 때 React DOM 리소스 힌트를 사용한다
- `rendering-script-defer-async` - script 태그에는 defer나 async를 사용한다

### 7. JavaScript 성능 (LOW-MEDIUM)

- `js-batch-dom-css` - CSS 변경은 클래스나 cssText로 묶는다
- `js-index-maps` - 반복 조회에는 Map을 만든다
- `js-cache-property-access` - 반복문에서 객체 속성을 캐시한다
- `js-cache-function-results` - 함수 결과를 모듈 수준 Map에 캐시한다
- `js-cache-storage` - localStorage/sessionStorage 읽기를 캐시한다
- `js-combine-iterations` - 여러 filter/map을 하나의 반복문으로 합친다
- `js-length-check-first` - 비용이 큰 비교 전에 배열 길이를 확인한다
- `js-early-exit` - 함수에서 일찍 반환한다
- `js-hoist-regexp` - RegExp 생성은 반복문 밖으로 끌어올린다
- `js-min-max-loop` - 최소/최댓값은 sort 대신 반복문으로 구한다
- `js-set-map-lookups` - O(1) 조회에는 Set/Map을 사용한다
- `js-tosorted-immutable` - 불변성을 위해 toSorted()를 사용한다
- `js-flatmap-filter` - flatMap으로 map과 filter를 한 번에 처리한다
- `js-request-idle-callback` - 중요하지 않은 작업은 브라우저 유휴 시간으로 미룬다

### 8. 고급 패턴 (LOW)

- `advanced-effect-event-deps` - `useEffectEvent` 결과를 effect 의존성에 넣지 않는다
- `advanced-event-handler-refs` - 이벤트 핸들러를 ref에 저장한다
- `advanced-init-once` - 앱 초기화는 앱 로드당 한 번만 한다
- `advanced-use-latest` - 안정적인 콜백 ref에는 useLatest를 사용한다

## 사용 방법

자세한 설명과 코드 예시는 개별 규칙 파일을 읽는다.

```
rules/async-parallel.md
rules/bundle-barrel-imports.md
```

각 규칙 파일에는 다음이 담겨 있다.
- 왜 중요한지에 대한 간단한 설명
- 잘못된 코드 예시와 설명
- 올바른 코드 예시와 설명
- 추가 맥락과 참고 자료
