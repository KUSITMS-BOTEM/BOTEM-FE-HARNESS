# 단위 테스트 병렬 실행 시 간헐 시간 초과

- 분류: 트러블슈팅
- 날짜: 2026-12-02
- 관련: 이슈 #316, 브랜치 `fix/316-unit-test-parallel-flaky`, [vitest.config.ts](../../vitest.config.ts), [vitest.setup.ts](../../vitest.setup.ts)

## 문제 상황

`pnpm test`로 전체를 병렬 실행하면 매번 다른 테스트가 시간 초과로 실패하고, 단독 실행하면 통과했다. 타임아웃 증가(`testTimeout: 15000`, `asyncUtilTimeout: 5000`)로 가려 둔 상태라 느린 테스트가 드러나지 않았다.

## 과정

- 이슈가 의심한 `user.type("9".repeat(400))`(912ms)와 `goToPasswordSheet` 흐름(424ms)은 전체 실행에서도 가장 느린 축이 아니었다. 가장 느린 케이스는 3~3.8초로 `FundingOpenSheet`·`SurpriseOpenSheet` 계열이었지만, 이들은 타임아웃을 낮춰도 실패하지 않았다.
- 임시 타임아웃을 하나씩 기본값으로 되돌려 실제로 깨지는 곳을 찾았다.
  - `testTimeout` 5초(기본)로 전체 실행: 전부 통과
  - `asyncUtilTimeout` 1초(기본)로 전체 실행: `MyProfileContainer`의 "이름·생일 행 전체를 누르면 각 수정 시트를 연다" 1건 실패
- 이 케이스는 `next/dynamic`으로 지연 로딩하는 시트 2개를 한 테스트에서 처음 불러오며, 첫 import 변환 비용이 병렬 부하에서 `findBy` 대기(1초)를 넘겼다. 단독 실행에서도 약 2초였다.
- `maxWorkers`·`pool`은 8코어 기본값에서 이상이 없어 바꾸지 않았다. 시간 초과 후 입력이 다음 테스트로 새는 연쇄 실패는 이번 실행에서 재현되지 않았다.

## 해결

- `MyProfileContainer.test.tsx`의 `beforeAll`에서 지연 로딩 시트 2개를 미리 import해 모듈 캐시에 올린다.
- `FundingContributeSheet.test.tsx`의 400자 입력을 `user.type`에서 `user.click` + `user.paste`로 바꾼다. 키 입력 400회 시뮬레이션이 부하에서 5초를 넘긴 이력이 있다.
- 임시 타임아웃을 `testTimeout` 15000 → 10000, `asyncUtilTimeout` 5000 → 3000으로 낮춘다. 기본값까지 되돌리지 않은 것은 코어 수가 적은 CI에서 다시 흔들릴 여지를 남기기 위해서다.

## 개선 결과

| 지표                                          | 개선 전  | 개선 후                | 측정 도구                              |
| --------------------------------------------- | -------- | ---------------------- | -------------------------------------- |
| "이름·생일 행 전체를 누르면…" 케이스 (전체 중) | 1996ms   | 134ms (파일 단독 실행) | `vitest --reporter=verbose`            |
| "지나치게 긴 숫자를 넣어도…" 케이스           | 912ms    | 38ms (파일 단독 실행)  | `vitest --reporter=verbose`            |
| `asyncUtilTimeout` 1초에서 전체 실행 실패 수   | 1건      | 미측정 (3000으로 올려 3회 연속 0건) | `vitest run --project unit`            |
| 전체 단위 테스트 소요 (8코어)                 | 126.6초  | 126.2~134.2초 (3회)    | `vitest run --project unit`            |
