---
description: 비동기 화면의 로딩·에러·빈 상태 규칙 (평가 항목 — API 처리 신뢰성, 사용자 피드백)
paths:
  - "src/widgets/**/*.tsx"
  - "src/hooks/**/*.ts"
  - "src/apis/**/*.ts"
---

# Async States

큐시즘 평가 「API 신뢰성 15%」「UI/UX 30%(로딩·오류 피드백)」 대응. 서버 데이터를 보여주는 화면은 **로딩 · 에러 · 빈 상태 · 성공 4가지를 모두 다뤄야 완료**다. 성공 경로만 구현하고 끝내지 않는다.

## 상태별 처리

| 상태      | 처리                                                                                                                                                                  |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 로딩      | 스켈레톤(`/skeleton` 스킬, 위치는 [code_style.md](code_style.md) 「스켈레톤 위치」). `return null`로 비워 두지 않는다. 버튼 요청은 `isPending`으로 로딩 표시        |
| 에러      | 사용자에게 원인과 다음 행동을 안내한다. 전역은 `QueryCache`/`MutationCache` `onError` + `src/constants/errorMessages.ts`(결정: [global_error_message_mapping.md](../../docs/decisions/global_error_message_mapping.md)), 화면 단위 예외는 `meta: { skipGlobalError: true }` + 훅 `onError`. 조회 실패 화면에는 재시도 수단(`refetch`)을 둔다 |
| 빈 상태   | 데이터가 `[]`/없음일 때 빈 화면 대신 안내 문구(+ 가능하면 다음 행동 CTA)를 보여준다                                                                                  |
| 성공      | 응답을 가공 없이 믿지 말고 화면에 필요한 값이 없을 때(null·누락)를 방어한다. 값을 지어내 채우지 않는다                                                                |

## 규칙

- 새 쿼리를 화면에 연결할 때 위 4가지 중 빠진 것이 없는지 점검하고, 의도적으로 생략하면 보고에 이유를 적는다.
- 렌더 중 예외로 앱이 죽지 않도록 라우트 단위 `error.tsx`/`global-error.tsx`(이미 존재)에 맡기되, 예상 가능한 실패(요청 실패)는 위 에러 처리로 먼저 다룬다.
- 요청 실패 후 재시도·재클릭이 가능해야 한다 — mutation 버튼은 실패 때만 잠금을 푼다([code_style.md](code_style.md) TanStack Query 절).
- 상태별 UI는 테스트에서 MSW로 에러·빈 응답을 만들어 최소 1건씩 검증한다([testing_guide.md](testing_guide.md)).
