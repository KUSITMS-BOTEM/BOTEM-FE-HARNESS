---
description: 백엔드 API 스펙을 받아 {domain}Service.ts·useQuery/useMutation 훅·MSW mock을 만들고 지정한 컴포넌트에 실데이터를 연결한다. 컴포넌트 props 이름·구조는 API 응답에 맞게 변형 가능.
---

백엔드 API(method+endpoint)와 연결할 컴포넌트만 받아, 백엔드 레포 소스코드에서 request/response 스펙을 직접 조회해 서비스 함수·훅·MSW mock을 만들고 컴포넌트에 실데이터를 연결한다.

## 입력 형식

```
/api-connect
API: {METHOD} {endpoint}                  예: GET /api/auth/kakao/login
컴포넌트: {파일 경로, 콤마 구분}
```

- 도메인은 endpoint에서 `/api/` 다음 첫 세그먼트로 자동 추론한다(예: `/api/auth/kakao/login` → `auth`). "도메인을 `{추론값}`로 가정합니다"라고 명시하고 넘어간다.
- `API`·`컴포넌트` 중 비어 있는 게 있으면 그 항목만 질문한다. 대상 컴포넌트는 추측하지 않는다(아래 "금지" 참고).
- request/response body·예시 데이터(mock)는 사용자에게 받지 않고 2단계에서 백엔드 레포를 직접 조회해 확정한다.

## 프로젝트 설정

- **백엔드 접속 정보**: Swagger UI 주소·로그인 계정·백엔드 레포 주소는 memory(`type: reference`)에서 확인한다. 없으면 `AskUserQuestion`으로 세 가지를 한 번에 물어보고, 받은 즉시 memory에 reference 타입으로 저장한다(`MEMORY.md` 색인 갱신 포함). **이 정보는 이 레포지토리(BOTEM-FE) 안의 어떤 파일에도 저장하지 않는다** — `.env`·docs·주석 등 레포 추적 대상에 절대 쓰지 않는다.
- 참고 서비스 파일: `src/apis/wish/wishService.ts` — ky 기반 `clientApi`(`src/apis/client.ts`) 호출 스타일만 참고. `clientApi.get/post/put/patch/delete<T>(path, body?)`가 이미 응답을 파싱해 `data`만 반환하므로(실패 시 `ApiError` throw) 서비스 함수에서 추가 `.then` 체인이 필요 없다. refreshToken 쿠키를 다루는 인증류 엔드포인트는 `postAuth`/`deleteAuth`를 쓴다(`src/apis/auth/authService.ts`, [security.md](../../rules/security.md) 참고). **타입을 서비스 파일에 인라인하는 방식은 참고하지 않는다** (아래 "타입 위치" 참고).
- 서비스 파일: `src/apis/{domain}/{domain}Service.ts` — 기존 파일 있으면 함수 추가(Edit), 없으면 신규(Write). 도메인 폴더는 kebab-case.
- 에러코드: `src/constants/errorMessages.ts`가 전체 에러코드(백엔드 Swagger + FE 자체 생성)의 노출 메시지·처리 방식(`dialog`/`inline`/`redirect`/`none`) 단일 소스다 (결정 배경: `docs/decisions/global_error_message_mapping.md`).
- 훅 위치: GET → `src/hooks/queries/{domain}/use{Name}.ts`, 그 외(POST/PUT/PATCH/DELETE) → `src/hooks/mutations/{domain}/use{Name}.ts`. API 1개당 파일 1개.
- **타입 위치(고정 규칙)**: API 요청/응답 타입은 항상 `src/types/{백엔드 리소스}/{리소스}.ts`에 `export`로 분리한다. `{domain}Service.ts`에서는 `import type`으로만 쓰고, 타입을 서비스 파일에 인라인하지 않는다.
- MSW: `src/apis/{domain}/{domain}Service.msw.ts`의 `{domain}Handlers` 배열에 `http.{method}('*/{endpoint}', ...)` 추가(없으면 신규 생성). 새 도메인이면 `src/mocks/handlers.ts`에서 import해 합친다. 응답 바디는 2단계에서 확정한 예시 데이터를 그대로 반환한다. 여러 도메인이 공유하는 mock 데이터·헬퍼는 `src/mocks/`에 둔다.
- 대상 컴포넌트가 기존에 물려 있던 mock 상수(`src/mocks/*.ts`)가 이번 연결로 더는 안 쓰이게 되면 제거한다 (본인 변경으로 생긴 dead code만).

## 절차

### 0단계 — 백엔드 접속 정보 확보

memory에서 Swagger 주소·계정·백엔드 레포 주소를 확인한다. 없으면 위 "프로젝트 설정" 규칙대로 물어보고 저장한다.

### 1단계 — 입력 확인

`API`(method+endpoint)·`컴포넌트` 중 비어 있거나 애매한 부분만 질문(객관식 우선). 충분하면 바로 2단계.

### 2단계 — 백엔드 레포에서 스펙 조회

- 로컬에 클론이 없으면 `gh repo clone {백엔드 레포} {scratchpad}/BOTEM-BE -- --depth 1`로 1회 클론한다(이미 있으면 `git -C {path} pull`로 최신화).
- endpoint 경로의 일부(마지막 세그먼트 등)로 레포 전체를 grep해 해당 `@RestController` 클래스·메서드를 찾는다. 클래스 레벨 `@RequestMapping`과 메서드 레벨 매핑을 합쳐 method+path가 입력과 일치하는지 확인한다.
- 메서드의 `@RequestBody` 파라미터 타입(request)과 반환 타입 안 페이로드 타입(response)에 해당하는 DTO 클래스 파일을 Read해 필드명·타입·필수 여부를 확정한다. `@Schema(example = ...)` 등 예시 값이 있으면 그대로 mock에 쓰고, 없으면 필드 타입에 맞는 placeholder 값을 만들어 쓰되 "추정 mock 값"임을 10단계 보고에 명시한다.
- 레포에서 해당 endpoint(컨트롤러 메서드)를 찾지 못하면(백엔드 미구현 등) 사용자에게 직접 물어보는 방식으로 폴백한다: request body·response body(필드별 설명)·예시 데이터(mock)를 받는다.
- 성공 응답 DTO와 함께 해당 엔드포인트의 4xx/5xx 에러 응답(코드·메시지)도 확인한다. 그중 `src/constants/errorMessages.ts`의 `ERROR_MESSAGES`에 없는 코드가 있으면 이번 연결에서 같이 추가한다(메시지는 백엔드가 준 그대로, 처리 방식은 다른 항목과 비슷한 성격을 참고해 `dialog`로 두고 확신이 없으면 `AskUserQuestion`으로 확인).

### 3단계 — 대상 컴포넌트 현재 상태 파악

- 지정된 대상 컴포넌트 파일들을 Read.
- 그 컴포넌트를 렌더링하는 상위 페이지/위젯도 Read해서, 현재 mock 데이터를 어떻게 넘기고 있는지·교체 지점이 어디인지 파악한다.

### 4단계 — 타입 작성

`src/types/{리소스}/`에 요청/응답 타입 파일을 작성한다 (위 "타입 위치" 규칙).

### 5단계 — 서비스 함수 작성

`src/apis/{domain}/{domain}Service.ts`에 호출 함수를 추가한다.

### 6단계 — 훅 작성

GET → `useQuery`, 그 외 → `useMutation`. `queryFn`/`mutationFn`은 서비스 함수를 직접 참조한다. 새 훅 파일은 규칙 자동 주입이 늦으므로 [tanstack_query.md](../../rules/tanstack_query.md)를 먼저 Read해 쿼리 키 설계와 mutation 이후 반영 방식(2단계 response가 `OK`뿐이면 `invalidateQueries`, 반영된 값이 오면 `setQueryData`)을 따른다.

### 7단계 — MSW mock 추가

`src/apis/{domain}/{domain}Service.msw.ts`에 핸들러를 추가한다(새 도메인이면 `src/mocks/handlers.ts`에서 import해 합치기). 응답은 2단계에서 확정한 예시 데이터(또는 추정 placeholder) 그대로.

### 8단계 — 컴포넌트 연결

- 기본 원칙: **대상 컴포넌트(leaf)의 props 정의는 웬만하면 건드리지 않는다.** API 필드 → 컴포넌트 props 매핑은 상위 Container(`widgets/{domain}/{PageName}Container.tsx`) 또는 `utils/{domain}/`의 순수 함수에서 처리한다.
  - 매핑이 단순 이름 변경 수준이면 상위 컴포넌트에 인라인.
  - 분기·변환 로직(부호→방향, 배열 재구성 등)이 있으면 `utils/{domain}/`의 순수 함수로 분리 ([code_style.md](../../rules/code_style.md) 함수 길이·역할 분리 기준).
- **예외**: API 응답 구조와 컴포넌트 props 구조가 근본적으로 안 맞으면(배열 형태 자체가 다름, 필드 의미가 다름 등) leaf 컴포넌트의 props 이름·타입 변경이 나을 수 있다 — 바꾸기 전에 `AskUserQuestion`으로 확인한다.
- **응답에 없는 필드를 컴포넌트가 요구하는 경우**: 값을 임의로 지어내지 않는다. `AskUserQuestion`으로 처리 방법을 확인한다 (예: 클라이언트 로컬 저장, prop optional화, 이번 연결 범위에서 제외 등 선택지 제시).
- 비동기 상태: [async_states.md](../../rules/async_states.md)에 따라 로딩·에러·빈 상태를 모두 다룬다. 스켈레톤이 아직 없으면 `return null`로 두지 말고 `/skeleton` 적용 여부를 사용자에게 확인하고, 에러(재시도 포함)·빈 상태 UI가 없으면 10단계 보고에 "미처리"로 명시한다.

### 9단계 — 가벼운 자기 검증

`npx tsc --noEmit -p .`와 `pnpm lint`를 `run_in_background: true`로 실행해 타입·린트 에러만 확인한다. **`pnpm test`와 `/security-review`는 이 스킬 안에서 실행하지 않는다** — `src/api`·`src/hooks`·`src/widgets` 변경은 세션 훅(stop-review-gate)이 턴 종료 시 자동으로 지시한다.

### 10단계 — 결과 보고

```
스펙 출처: 백엔드 레포 {커밋/경로} | (폴백) 사용자 입력

생성/수정 파일:
- src/types/{리소스}/...
- src/apis/{domain}/{domain}Service.ts
- src/hooks/queries|mutations/{domain}/use....ts
- src/apis/{domain}/{domain}Service.msw.ts (새 도메인이면 src/mocks/handlers.ts도)
- (컴포넌트/헬퍼 연결 파일)

추정 mock 값: {있으면 필드와 추정 근거 명시, 없으면 "없음"}

errorMessages.ts 업데이트: {추가한 코드와 메시지, 없으면 "없음"}

검증:
- 실행: tsc --noEmit, pnpm lint
- 미실행: pnpm test, /security-review (세션 훅이 자동 지시)
```

## 금지

- 대상 컴포넌트가 명시되지 않았는데 임의로 페이지를 추측해 연결하지 않는다.
- 응답에 없는 값을 임의로 지어내 컴포넌트에 채우지 않는다 — 반드시 `AskUserQuestion`으로 확인한다.
- 레포/Swagger에서 못 찾은 스펙 필드를 추측해 mock에 채울 때는 반드시 "추정 값"임을 보고에 명시한다 (조용히 실제 스펙처럼 다루지 않는다).
- `{domain}Service.ts`에 요청/응답 타입을 인라인하지 않는다.
- 백엔드 접속 정보(Swagger 계정·백엔드 레포 주소 등)를 이 레포지토리 안의 어떤 파일에도 저장하지 않는다 — memory(레포 외부)에만 저장한다.
- `pnpm test` / `/security-review` / 커밋을 이 스킬 안에서 대신 실행하지 않는다.
