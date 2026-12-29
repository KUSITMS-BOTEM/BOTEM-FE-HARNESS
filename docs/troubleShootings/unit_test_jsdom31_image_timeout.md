# jsdom 31에서 완료 시트 테스트 시간 초과

- 분류: 트러블슈팅
- 날짜: 2026-12-29
- 관련: PR #379, 브랜치 `dependabot/npm_and_yarn/jsdom-31.0.1`, [vitest.setup.ts](../../vitest.setup.ts)

## 문제 상황

jsdom 30.1.2 → 31 업데이트 PR의 CI `unit-shard`에서 9건이 `testTimeout`(10초)을 넘겨 실패했다. 모두 `FundingOpenCompleteSheet`(완료 시트·공유 카드)를 여는 테스트였고, 로컬에서는 통과했다.

## 과정

- `SurpriseOpenSheet`의 완료 화면 테스트를 단계별로 재니 `findByText` 대기가 jsdom 30에서 36ms, 31에서 3,446ms였다.
- 그 구간의 CPU 프로파일 3.9초 중 3.6초가 `html-to-image`의 `cloneCSSStyle`이었다. 시트가 열리면 `usePreparedImageSave`가 저장 이미지를 미리 만드는데, 노드마다 `style.setProperty`를 반복한다.
- jsdom 31은 `setProperty`마다 `cssText` 전체를 다시 직렬화해(`serializeDeclarationBlock`) 속성 수의 제곱으로 느려진다. 브라우저 동작에는 영향이 없다.

## 해결

`vitest.setup.ts`에서 `html-to-image`의 `toSvg`를 곧바로 실패하도록 모킹했다. jsdom은 원래 이미지를 그리지 못한다. 이미지 생성을 검증하는 `saveNodeAsImage.test.ts`는 자체 모킹이 우선한다. 타임아웃은 늘리지 않았다.

## 개선 결과

| 지표 (로컬, jsdom 31)                  | 개선 전            | 개선 후       | 측정 도구                             |
| -------------------------------------- | ------------------ | ------------- | ------------------------------------- |
| `SurpriseOpenSheet` 완료 화면 테스트 4건 | 4,635~4,859ms      | 1,505~1,612ms | `vitest --reporter=verbose` (파일 단독) |
| 전체 단위 테스트                       | 미측정             | 3,611건 통과, 96.5초 | `pnpm test`                    |

참고로 jsdom 30.1.2에서 위 4건은 2,274~2,343ms였다. CI 수치는 `미측정`이며 push 후 `unit-shard` 로그로 확인한다.
