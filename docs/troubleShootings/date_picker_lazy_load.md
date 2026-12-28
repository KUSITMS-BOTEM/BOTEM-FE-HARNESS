# 날짜 선택 달력·휠 시트 지연 로딩

## 문제 상황

`SelectBox`가 `DatePickerPopover`(react-day-picker)와 `DateWheelSheet`(react-mobile-picker)를 정적으로 import했다. 날짜를 고르지 않거나 `variant="select"`만 쓰는 화면, `SelectBox`를 지연 로딩하지 않는 모든 라우트가 첫 화면 JS에 두 라이브러리를 실었다.

## 과정

- `react-best-practices` 스킬의 `bundle-dynamic-imports` 규칙으로 `src/`를 점검하다 찾았다.
- `DatePickerPopover`를 통째로 지연 로딩하면 그 안의 트리거 버튼까지 늦게 나타나 레이아웃이 밀리고 첫 클릭을 놓친다. 버튼은 남기고 달력 본체만 나누기로 했다.

## 해결

- 달력 본체를 `src/components/DatePickerCalendar.tsx`로 분리해 팝오버를 열 때 `next/dynamic`으로 받는다.
- `DateWheelSheet`는 `MountOnOpen` + `withLazyLoadBoundary`로 처음 열 때 받는다.
- 로딩 실패는 기존 방식(`retryImport` + `LazyLoadBoundary`)으로 안내한다.
- 테스트는 열고 난 뒤 `findBy`로 기다리도록 바꿨다. Storybook 테스트는 캐시가 없으면 Vite가 `next/dynamic`을 도중에 최적화하며 새로고침해 실패하므로 `vitest.config.ts`의 `optimizeDeps.include`에 넣었다.

## 개선 결과

측정 도구: `pnpm build`의 `.next/diagnostics/route-bundle-stats.json` (`firstLoadUncompressedJsBytes`, 비압축)

| 라우트 | 전 (KB) | 후 (KB) | 차이 |
| --- | --- | --- | --- |
| `/auth/profile-check` | 889.0 | 800.9 | -88.1 |
| `/friends/[friendId]` | 1063.4 | 981.9 | -81.5 |
| `/wish/[wishId]` | 1046.1 | 965.1 | -81.0 |
| `/friends/[friendId]/wish/[wishId]` | 1039.6 | 958.5 | -81.0 |
| `/auth/payout-account` | 917.9 | 836.9 | -81.0 |
| `/funding/[fundingId]/result` | 915.0 | 834.0 | -81.0 |
| `/funding/[fundingId]/reveal` | 957.1 | 876.6 | -80.6 |

- LCP·TBT 등 화면 지표는 미측정. `/perf` 절차(로컬 Lighthouse 3회, MSW 빌드)로 `/auth/profile-check`를 전후 비교하면 된다.
- 대가: 달력·휠을 처음 열 때 코드를 받는 지연이 생긴다(미측정).
