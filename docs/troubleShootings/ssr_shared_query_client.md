# 서버가 공유하던 QueryClient 때문에 앞 요청의 값이 첫 HTML에 섞이던 문제

- 분류: 트러블슈팅
- 날짜: 2026-12-03
- 관련: 이슈 #337, 브랜치 `fix/337-query-cache-and-effect-cleanup`, 커밋 `d0c2de8`, `src/lib/queryClient.ts`, `src/lib/QueryProvider.tsx`

## 문제 상황

`src/lib/queryClient.ts`가 `QueryClient`를 모듈 전역으로 하나 만들어 export했다. 브라우저에서는 탭마다 따로라 문제가 없지만, 서버에서는 같은 프로세스가 처리하는 모든 요청이 캐시를 함께 쓴다.

공유 링크(`/share/[shareKey]`)는 서버에서 받은 값을 `HydrationBoundary`로 넘긴다. 이 값이 공유 캐시에 남아, 다음 요청의 첫 HTML에 앞 요청의 달성률이 나올 수 있었다. 사용자 신고가 아니라 상태관리 코드 검토에서 찾았고, 운영에서 실제로 일어났는지는 확인하지 않았다.

## 과정

1. Node 환경 테스트에서 `QueryProvider`를 `renderToString`으로 연달아 두 번 그려 재현했다. 10을 넘긴 요청 다음에 50을 넘긴 요청을 그리면 10이 나왔다. 값을 넘기지 않은 요청에도 앞 요청의 값이 보였다.
2. `HydrationBoundary`는 캐시에 이미 있는 쿼리를 렌더 중에 덮어쓰지 않고 effect로 미룬다. 서버에서는 effect가 실행되지 않아, 더 새로운 값을 넘겨도 앞 요청의 값으로 HTML이 만들어진다.

## 해결

- `getQueryClient()`를 만들어 서버에서는 호출할 때마다 새로 만들고, 브라우저에서는 하나를 재사용한다. `QueryProvider`가 이 함수를 쓴다.
- 전역 인스턴스를 import하던 온보딩 완료·프로필 수정 mutation은 `useQueryClient()`로 바꿨다. 이제 전역 인스턴스를 export하지 않아 같은 실수를 하기 어렵다.
- 회귀 테스트: `src/lib/__tests__/QueryProvider.ssr.test.tsx`

## 개선 결과

| 지표                                | 개선 전          | 개선 후  | 측정 도구                |
| ----------------------------------- | ---------------- | -------- | ------------------------ |
| 50을 넘긴 요청의 HTML(앞 요청은 10) | 10               | 50       | Vitest, `renderToString` |
| 값을 넘기지 않은 요청의 HTML        | 앞 요청의 값(10) | 스켈레톤 | Vitest, `renderToString` |
| 운영 공유 링크에서 값이 섞인 빈도   | 미측정           | 미측정   | -                        |

## 남은 한계

- 배포된 서버에서는 확인하지 않았다. 달성률이 바뀐 직후 공유 링크의 HTML을 `curl`로 받아, 첫 HTML의 값이 API 응답과 같은지 보면 된다.
