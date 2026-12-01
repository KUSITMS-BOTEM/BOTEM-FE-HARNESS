# 단위 테스트 병렬 실행 시 간헐 실패 해결

## 배경

`pnpm test`로 전체를 병렬 실행하면 매번 다른 테스트가 시간 초과로 실패한다. 실패한 파일만 단독 실행하면 통과한다.

- 1회차: "편지 시트에서 다음을 누르면 비밀번호 입력 시트가 나타난다" 실패 (전체 실행 2582ms, 단독 636ms. `findByLabelText` 기본 대기 1초 초과). 당시 `FundingShareContainer.test.tsx`에 있었고 지금은 `FundingDetailView.test.tsx`에 있다
- 2회차: `FundingContributeSheet.test.tsx` 3건 실패 ("지나치게 긴 숫자…"가 5000ms 초과 후, 뒤따르는 테스트가 연쇄 실패)

## 임시 조치

- `vitest.config.ts` `unit` 프로젝트에 `testTimeout: 15000`
- `vitest.setup.ts`에서 testing-library `asyncUtilTimeout: 5000`

타임아웃을 늘려 가린 것이라 실제로 느린 테스트는 드러나지 않는다.

## 할 일

- 느린 테스트 파악: `pnpm test --reporter=verbose`로 파일·케이스별 소요 시간 측정. 특히 `user.type("9".repeat(400))`처럼 키 입력을 많이 시뮬레이션하는 테스트(`user.paste`나 `fireEvent.change`로 대체 가능한지)
- 시트 여러 단계를 `user-event`로 넘기는 흐름 테스트(`FundingDetailView.test.tsx`의 `goToPasswordSheet`를 쓰는 케이스)의 단계 수·렌더 비용 점검
- 워커 수(`maxWorkers`)·`pool` 설정이 이 머신/CI 코어 수에 맞는지 확인
- 한 테스트가 시간 초과된 뒤 다음 테스트로 입력이 새는 연쇄 실패가 재현되는지 확인
- 원인을 고친 뒤 위 임시 타임아웃을 되돌리거나 줄이고, 전후 소요 시간을 측정해 [troubleShootings/](../troubleShootings/README.md)에 기록 (측정 전 수치는 `미측정`)
