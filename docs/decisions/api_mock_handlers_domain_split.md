# MSW 핸들러를 handlers.ts 한 파일에 모으지 않고 도메인별로 분리한다

> 작성일: 2026-11-10

## 맥락

`src/mocks/handlers.ts`는 모든 도메인의 MSW mock 핸들러를 하나의 배열에 누적하는 구조였다. 조사 시점 기준 95줄에 7개 핸들러(`auth`, `user`, `wish` 3개 도메인)가 들어 있었고, 도메인 구분은 주석과 배열 내 순서로만 되어 있었다.

같은 레이어인 `src/apis/`는 이미 `src/apis/{domain}/{domain}Service.ts`로 도메인별 파일 분리가 되어 있고, 훅(`src/hooks/queries|mutations/{domain}/use{Name}.ts`)도 API 1개당 파일 1개로 쪼개져 있다. mock만 유일하게 "모든 도메인·모든 API를 한 파일에 누적"하는 비대칭 구조였다.

`.claude/skills/api-connect/SKILL.md`의 6단계는 "`handlers.ts`에 핸들러를 추가한다"고만 지시해, 새 API가 추가될 때마다 같은 파일에 계속 append되는 구조를 강제하고 있었다. 도메인이 3개뿐인 지금도 혼재가 시작되었고, 도메인·API가 늘어날수록(예: 도메인 10개 × API 5개 = 50개 핸들러) 선형으로 쌓여 검색성이 떨어질 리스크가 있다.

## 결정

MSW 핸들러 정의를 도메인별로 분리해 `src/apis/{domain}/{domain}Service.msw.ts`에 둔다. `src/mocks/handlers.ts`는 각 도메인 핸들러 배열을 import해 합치는 **aggregator로만** 남긴다.

```ts
// src/apis/wish/wishService.msw.ts
export const wishHandlers = [
  http.get('*/wishes/:wishId', ...),
];

// src/mocks/handlers.ts
import { authHandlers } from '@/apis/auth/authService.msw';
import { userHandlers } from '@/apis/user/userService.msw';
import { wishHandlers } from '@/apis/wish/wishService.msw';

export const handlers = [...authHandlers, ...userHandlers, ...wishHandlers];
```

확장자는 `.msw.ts`로 확정한다(`.mock.ts`가 아니다) — 파일 내용이 "MSW 라이브러리 전용 `http.{method}` 핸들러 정의"이기 때문에, 라이브러리 결합을 파일명에 명시하는 쪽이 더 정확하다. 나중에 MSW를 다른 mocking 도구로 교체해도 파일명만 보고 바로 교체 대상을 식별할 수 있다.

`.claude/skills/api-connect/SKILL.md`의 mock 작성 단계도 "`{domain}Service.msw.ts`에 핸들러 추가 → `handlers.ts`에서 import해 합치기"로 수정한다.

## 근거

- `apis/`·`hooks/` 레이어와 동일하게 "도메인별 파일 분리" 원칙을 mock에도 적용해 레이어 간 비대칭을 없앤다.
- mock 핸들러를 실제 서비스 파일(`{domain}Service.ts`)과 같은 폴더에 두면, 그 도메인의 API를 수정할 때 mock도 바로 옆에서 같이 보여 누락을 줄인다.
- `handlers.ts`를 완전히 없애지 않고 aggregator로 남기는 이유: MSW의 `setupServer`/`setupWorker`가 단일 핸들러 배열을 요구하므로, 합치는 지점 자체는 필요하다. 다만 그 파일에 실제 핸들러 "정의"가 쌓이지 않도록 한다.

## 버린 대안

- **`src/mocks/{domain}.ts`로 분리(apis 폴더 밖에 유지)**: mock을 실제 서비스 코드와 분리된 위치에 두면, API 스펙이 바뀔 때 mock을 함께 고쳐야 한다는 사실을 놓치기 쉽다. 서비스 파일과 나란히 두는 쪽이 변경 시 눈에 더 잘 들어온다.
- **`src/apis/{domain}/mocks/{domain}Handlers.ts`(도메인 폴더 안에 mocks 하위 폴더)**: 도메인 폴더 하나당 하위 폴더가 하나 더 생겨 깊이가 늘어난다. 지금 도메인당 파일 개수(service 1개 + mock 1개 + 테스트)가 적어 하위 폴더까지 만들 필요는 없다고 판단.
- **`.mock.ts` 확장자**: 더 범용적인 이름이라 데이터 목(mock data)으로도 오인될 수 있음. 내용이 명확히 MSW 핸들러이므로 `.msw.ts`가 더 정확.

## 영향

- 새 API를 MSW로 mocking할 때 더 이상 `src/mocks/handlers.ts`에 직접 작성하지 않는다. 해당 도메인 `{domain}Service.msw.ts`를 만들거나 수정한 뒤, `handlers.ts`의 import·합치기 배열에 반영한다.
- `.claude/skills/api-connect/SKILL.md`의 6단계 지시를 실제 코드 반영 시점에 함께 수정해야 한다.
- 기존 `src/mocks/handlers.ts`의 7개 핸들러(auth 2, user 3, wish 1 등)를 각 도메인 `.msw.ts` 파일로 옮기는 마이그레이션이 필요하다 — 전면 일괄이 아니라 해당 도메인을 건드릴 때 점진적으로 진행해도 무방하다(마이그레이션 자체는 영향 범위가 작아 한 번에 처리해도 된다).
