---
description: 백엔드 API 스펙을 받아 {domain}Service.ts·useQuery/useMutation 훅·MSW mock을 만들고 지정한 컴포넌트에 실데이터를 연결한다. 컴포넌트 props 이름·구조는 API 응답에 맞게 변형 가능.
---

백엔드 API 스펙(도메인·기능 설명·method·endpoint·request/response body·mock data)을 받아 서비스 함수·훅·MSW mock을 만들고, 지정한 컴포넌트에 실데이터를 연결한다.

## 입력 형식

```
/api-connect
도메인: {domain}                          예: dashboard
기능 설명: {한 줄 설명}
method: GET | POST | PUT | PATCH | DELETE
endpoint: {경로}                          예: /dashboard/summary
데이터를 사용하는 컴포넌트: {파일 경로, 콤마 구분}
request body: {구조 또는 "없음"}
response body: {필드별 설명 — 표 또는 나열}
예시 데이터 구조(mock): {JSON}
```

- `도메인`이 없으면 endpoint의 첫 경로 세그먼트로 추론하되, "도메인을 `{추론값}`로 가정합니다"라고 명시하고 넘어간다 (되돌릴 필요가 생기면 사용자가 바로잡는다).
- `response body`·`예시 데이터`·`대상 컴포넌트` 중 비어 있는 게 있으면 그 항목만 짚어 추가 질문한다. 전체 스펙을 다시 요청하지 않는다.

## 프로젝트 설정

- 참고 서비스 파일: `src/api/authService.ts` — axios 호출부 스타일(`baseApi.{method}(...).then((res) => res.data.data)`)만 참고. **타입을 서비스 파일에 인라인하는 방식은 참고하지 않는다** (아래 "타입 위치" 참고).
- 서비스 파일: `src/api/{domain}Service.ts` — 기존 파일 있으면 함수 추가(Edit), 없으면 신규(Write).
- 훅 위치: GET → `src/hooks/queries/{domain}/use{Name}.ts`, 그 외(POST/PUT/PATCH/DELETE) → `src/hooks/mutations/{domain}/use{Name}.ts`. API 1개당 파일 1개.
- **타입 위치(고정 규칙)**: API 요청/응답 타입은 항상 `src/types/{백엔드 리소스}/{리소스}.ts`에 `export`로 분리한다. `{domain}Service.ts`에서는 `import type`으로만 쓰고, 타입을 서비스 파일에 인라인하지 않는다 ([decisions/api_type_naming_backend_domain.md](../../../docs/decisions/api_type_naming_backend_domain.md) 컨벤션). `authService.ts`의 인라인 방식은 이 결정 이전의 예외이며 새 코드의 기준이 아니다.
- MSW: `src/apis/{domain}/{domain}Service.msw.ts`의 `{domain}Handlers` 배열에 `http.{method}('*/{endpoint}', ...)` 추가(없으면 신규 생성). 새 도메인이면 `src/mocks/handlers.ts`에서 import해 합친다. 응답 바디는 사용자가 준 예시 데이터를 그대로 반환한다. 여러 도메인이 공유하는 mock 데이터·헬퍼는 `src/mocks/`에 둔다.
- 대상 컴포넌트가 기존에 물려 있던 mock 상수(`src/mocks/*.ts`)가 이번 연결로 더는 안 쓰이게 되면 제거한다 (본인 변경으로 생긴 dead code만).

## 절차

### 1단계 — 스펙 확인

입력 필드 중 비어 있거나 애매한 부분만 질문(객관식 우선). 충분하면 바로 2단계.

### 2단계 — 대상 컴포넌트 현재 상태 파악

- 지정된 대상 컴포넌트 파일들을 Read.
- 그 컴포넌트를 렌더링하는 상위 페이지/위젯도 Read해서, 현재 mock 데이터를 어떻게 넘기고 있는지·교체 지점이 어디인지 파악한다.

### 3단계 — 타입 작성

`src/types/{리소스}/`에 요청/응답 타입 파일을 작성한다 (위 "타입 위치" 규칙).

### 4단계 — 서비스 함수 작성

`src/api/{domain}Service.ts`에 axios 호출 함수를 추가한다.

### 5단계 — 훅 작성

GET → `useQuery`, 그 외 → `useMutation`. `queryFn`/`mutationFn`은 서비스 함수를 직접 참조한다.

### 6단계 — MSW mock 추가

`src/apis/{domain}/{domain}Service.msw.ts`에 핸들러를 추가한다(새 도메인이면 `src/mocks/handlers.ts`에서 import해 합치기). 응답은 사용자가 준 예시 데이터 그대로.

### 7단계 — 컴포넌트 연결

- 기본 원칙: **대상 컴포넌트(leaf)의 props 정의는 웬만하면 건드리지 않는다.** API 필드 → 컴포넌트 props 매핑은 상위 Container(`widgets/{domain}/{PageName}Container.tsx`) 또는 `utils/{domain}/`의 순수 함수에서 처리한다.
  - 매핑이 단순 이름 변경 수준이면 상위 컴포넌트에 인라인.
  - 분기·변환 로직(부호→방향, 배열 재구성 등)이 있으면 `utils/{domain}/`의 순수 함수로 분리 ([code_style.md](../../rules/code_style.md) 함수 길이·역할 분리 기준).
- **예외**: API 응답 구조와 컴포넌트 props 구조가 근본적으로 안 맞으면(배열 형태 자체가 다름, 필드 의미가 다름 등) leaf 컴포넌트의 props 이름·타입 변경이 나을 수 있다 — 바꾸기 전에 `AskUserQuestion`으로 확인한다.
- **응답에 없는 필드를 컴포넌트가 요구하는 경우**: 값을 임의로 지어내지 않는다. `AskUserQuestion`으로 처리 방법을 확인한다 (예: 클라이언트 로컬 저장, prop optional화, 이번 연결 범위에서 제외 등 선택지 제시).
- 로딩 상태: 쿼리 데이터가 `undefined`인 동안은 `if (!data) return null` 정도로 단순 처리한다. 스켈레톤 등 별도 로딩 UI가 필요하면 먼저 확인한다.

### 8단계 — 가벼운 자기 검증

`npx tsc --noEmit -p .`와 `pnpm lint`를 `run_in_background: true`로 실행해 타입·린트 에러만 확인한다. **`pnpm test`와 `/security-review`는 이 스킬 안에서 실행하지 않는다** — `src/api`·`src/hooks`·`src/widgets` 변경은 세션 훅(stop-review-gate)이 턴 종료 시 자동으로 지시한다.

### 9단계 — 결과 보고

```
생성/수정 파일:
- src/types/{리소스}/...
- src/api/{domain}Service.ts
- src/hooks/queries|mutations/{domain}/use....ts
- src/apis/{domain}/{domain}Service.msw.ts (새 도메인이면 src/mocks/handlers.ts도)
- (컴포넌트/헬퍼 연결 파일)

검증:
- 실행: tsc --noEmit, pnpm lint
- 미실행: pnpm test, /security-review (세션 훅이 자동 지시)
```

## 금지

- 대상 컴포넌트가 명시되지 않았는데 임의로 페이지를 추측해 연결하지 않는다.
- 응답에 없는 값을 임의로 지어내 컴포넌트에 채우지 않는다 — 반드시 `AskUserQuestion`으로 확인한다.
- `{domain}Service.ts`에 요청/응답 타입을 인라인하지 않는다.
- `pnpm test` / `/security-review` / 커밋을 이 스킬 안에서 대신 실행하지 않는다.
