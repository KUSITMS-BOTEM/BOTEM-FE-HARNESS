# providers 폴더를 없애고 lib로 통합한다

> 작성일: 2026-11-10

## 맥락

`src/lib/`·`src/utils/`·`src/providers/`는 "성격별"로 나뉜 폴더였다.

- `lib/`: 특정 도메인에 속하지 않는 앱 전역 설정값·인스턴스 (React 컴포넌트 금지). 조사 시점 기준 `queryClient.ts` 1개 파일뿐.
- `providers/`: `'use client'` 전역 Provider 래퍼 컴포넌트. `QueryProvider.tsx`(3줄 wrapper), `MswProvider.tsx`, `MswInit.tsx` 3개 파일.
- `utils/`: 도메인 독립적 순수 함수(+ `{domain}Storage.ts` 네이밍 예외).

조사 결과 이 폴더 경계 자체가 실제로 깨진 사례는 없었다(`lib`의 설정 인스턴스를 `providers`가 JSX로 감싸는 패턴이 문서·코드 모두 일치). 다만 다음 두 가지가 지적됨.

1. `src/` 최상위에 `lib`·`providers`를 포함해 16개 폴더가 있어, 1~3개 파일짜리 소형 폴더가 많다는 점 자체가 탐색 부담이었다.
2. `MswInit.tsx`는 React Context를 만들지 않고 `worker.start()` 사이드이펙트 후 `children`을 그대로 반환하는 "부트스트랩 컴포넌트"라, `providers`라는 폴더명이 주는 "Context Provider" 기대와 결이 달랐다.

`lib`와 `providers`는 사실상 같은 라이브러리(TanStack Query, MSW)를 다루는 긴밀한 짝이면서도, 설정 인스턴스 1개 때문에 폴더가 별도로 존재했다.

## 결정

`src/providers/` 폴더를 없애고, 그 안의 `QueryProvider.tsx`·`MswProvider.tsx`·`MswInit.tsx`를 `src/lib/`로 옮긴다. `lib/`의 정의를 아래처럼 넓힌다.

- 기존: "특정 도메인에 속하지 않는 앱 전역 설정(React 컴포넌트가 아닌 순수 설정값·인스턴스)"
- 변경: "특정 도메인에 속하지 않는 앱 전역 설정값·인스턴스 **+ 이를 사용하는 `'use client'` wrapper/초기화 컴포넌트**"

`app/layout.tsx` 등에서의 import 경로를 `@/providers/...` → `@/lib/...`로 바꾸는 것 외에 폴더 내부 파일명·역할은 그대로 유지한다. `queryClient.ts`(설정 인스턴스)와 `QueryProvider.tsx`(그걸 감싸는 JSX wrapper)는 같은 폴더 안에서 파일명으로 구분한다.

`utils/`는 이번 결정 범위에서 제외(현행 유지) — 경계가 실제로 깨진 적 없고, 역할이 분명하다.

`src/` 최상위의 다른 소형 폴더(`store`·`constants`·`mocks`·`types`)도 이번 범위에서 제외한다. 각각 역할이 분명해 통합의 근거가 부족하고, 실제 불편이 생기면 그때 별도로 논의한다.

## 근거

- `queryClient.ts` 1개 파일 때문에 `lib/`라는 최상위 폴더를 따로 두는 것은 과한 분리였다 — 파일 1개와 그걸 쓰는 wrapper 3개를 같은 폴더에 두면 연관된 것들이 가까이 모인다.
- "설정 vs JSX" 구분을 폴더 단위가 아니라 파일명 단위(`queryClient.ts` vs `QueryProvider.tsx`)로 유지하면, 폴더 개수는 줄이면서도 둘을 구분하는 정보는 그대로 보존된다.
- `providers`라는 이름이 강하게 "React Context Provider"를 연상시켜 `MswInit.tsx`처럼 Context를 만들지 않는 부트스트랩 컴포넌트와 결이 안 맞았는데, `lib`라는 더 넓은 이름 아래 두면 이 불일치가 자연스럽게 해소된다.
- `store`·`constants`·`mocks`·`types`는 조사에서 폴더 경계 혼란 사례가 나오지 않았다 — 파일 수가 적다는 사실만으로 통합하면 오히려 각 폴더가 가진 분명한 의미(상태 관리, 상수, mock 설정, 타입)가 희석된다.

## 버린 대안

- **`lib`를 없애고 `queryClient.ts`를 `providers`로 옮기기(반대 방향 통합)**: 처음 검토했던 방향. 폐기 이유는 앞으로 React 컴포넌트가 아닌 전역 설정 파일(예: 라우터 설정, 로거 설정 등)이 더 늘어날 수 있어, `lib`라는 더 범용적인 이름을 유지하는 쪽을 선택함.
- **`lib`·`utils`·`providers` 세 폴더를 전부 하나로 통합**: `utils`는 "도메인 독립 순수 함수"라는 분명한 역할이 있고 이미 16개 파일로 그 자체로 충분히 큰 폴더라, 억지로 합치면 오히려 탐색이 어려워진다. 조사에서도 `utils`↔`lib` 경계가 깨진 사례는 없었다.
- **`store`·`constants`·`mocks`·`types`까지 이번에 함께 재검토**: 구체적으로 어떤 부분이 불편한지 사례가 없어 근거 없이 구조를 바꾸는 것은 피함. "폴더가 많다"는 느낌의 실질적 원인은 `lib`+`providers` 중복이었다고 판단.

## 영향

- `app/layout.tsx` 및 `QueryProvider`·`MswProvider`를 import하는 모든 파일의 경로를 `@/providers/...` → `@/lib/...`로 교체해야 한다.
- `.claude/rules/code_style.md`의 `lib/`(51~52번째 줄 부근) 설명을 통합본으로 교체하고, `providers/` 항목(53번째 줄)을 삭제해야 한다 — 실제 코드 반영 시점에 함께 수정.
- 앞으로 전역 설정 인스턴스든 그걸 감싸는 wrapper 컴포넌트든 모두 `src/lib/`에 둔다. 새 폴더(`providers/`)를 다시 만들지 않는다.
