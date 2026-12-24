# 홈 메뉴 시트가 서버 응답 뒤에야 열리던 문제

- 분류: 트러블슈팅
- 날짜: 2026-12-24
- 관련: #356, `fix/356-home-menu-sheet-open-delay`, `src/widgets/home/HomeContainer.tsx`, `src/widgets/home/HomeMyMenuSheet.tsx`

## 문제 상황

`/home` 우측 상단 메뉴 버튼을 눌러도 시트가 한참 뒤에 열려, 시트 안의 스켈레톤도 늦게 보였다.

## 과정

- 시트 코드의 지연 로딩(`next/dynamic`)은 홈 진입 때 바로 렌더하므로 클릭 시점과 무관했다. 시트 데이터 조회는 시트가 열린 뒤에 시작한다.
- 메뉴 열기·닫기가 `router.replace`로 `?menu=open`을 바꾸고 있었다. 홈 page는 `searchParams`를 읽는 동적 라우트라 서버 응답이 와야 URL이 바뀐다.
- 홈 서버 컴포넌트에 2초 지연을 임시로 넣자 시트도 그만큼 늦게 열려 원인을 확인했다. Playwright `page.route` 지연은 MSW 서비스 워커 때문에 적용되지 않아 서버 쪽에 넣었다.

## 해결

탭 전환과 같이 `window.history.replaceState`를 써서 서버를 거치지 않고 `useSearchParams`만 갱신한다.

## 개선 결과

| 지표                         | 개선 전       | 개선 후  | 측정 도구                            |
| ---------------------------- | ------------- | -------- | ------------------------------------ |
| 클릭 → 시트 표시             | 2,356~2,372ms | 58~85ms  | Playwright, 각 3회                   |
| 열기·닫기 3회의 `/home` 요청 | 열기마다 발생 | 0건      | Playwright 요청 기록                 |
| 닫기                         | 미측정        | 804~818ms | Playwright(`로그아웃` 버튼이 숨을 때까지) |

측정 조건: 로컬 프로덕션 빌드(MSW 목), 데스크톱 Chromium, **홈 서버 컴포넌트에 2초 지연을 임시 주입**. 배포 환경의 실제 지연은 미측정(배포 Network 탭에서 메뉴 클릭 → 시트 표시 시간으로 잴 수 있다).

## 남은 한계

`searchParams`를 읽는 동적 라우트에서 `router.replace`로 쿼리만 바꾸는 다른 화면이 있으면 같은 지연이 생긴다.
