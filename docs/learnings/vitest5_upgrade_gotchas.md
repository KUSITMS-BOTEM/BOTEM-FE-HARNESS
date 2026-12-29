# Vitest 5 업그레이드에서 CI만 실패한 것

2026-12-29, PR #383. 로컬 `pnpm test`는 전부 통과하는데 CI가 실패했다.

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| `tsc`·`next build`에서 `toHaveTextContent(/정규식/)`이 TS2345 | 브라우저 모드 매처가 정확히 일치하는 문자열만 받게 바뀌었고, 이 타입이 jsdom 테스트의 jest-dom 타입까지 덮는다 | jsdom 테스트는 `expect(el.textContent).toMatch(/…/)`. `toMatchTextContent`는 브라우저 모드 매처다 |
| 병합 job이 `ENOENT ... .vitest/blob` | blob 리포트 기본 경로가 `.vitest-reports/`에서 `.vitest/blob/`으로 바뀌었다 | 워크플로의 업로드·다운로드·개수 확인 경로를 함께 바꾼다 |

근거: Vitest 공식 마이그레이션 가이드(v4 → v5). `vitest`는 타입을 검사하지 않으므로 메이저 업그레이드 때는 `tsc --noEmit`도 돌린다.
