# 로컬 MSW에서 공유 링크(/share/...)를 주소창에 붙여넣으면 /home(비로그인은 /)으로 튕김

> 작성일: 2026-11-23
> 브랜치: `feat/212-gift-verify-share-sheet`
> 결론: **브라우저 목 상태는 새로고침하면 사라지고, /share/{shareKey} 서버 조회는 서버 MSW를 거치지 않아 notFound → / → /home 순서로 튕긴다**

## 증상 / 문제

- `NEXT_PUBLIC_MSW_ENABLED=1` 로컬에서 선물 인증을 마친 뒤 `http://localhost:3000/share/mock-share-key-13/gift`를 주소창에 붙여넣으면, 인증 결과 화면 대신 `/home`(로그인)·`/`(비로그인)으로 이동한다.
- 상세 주소 `/share/mock-share-key-13`을 직접 열어도 똑같이 튕긴다.
- `curl`로 보면 두 주소 모두 200이라, 서버 응답만으로는 문제가 안 보인다(not-found 화면도 스트리밍 응답이라 200).

## 원인 / 패턴

두 문제가 겹쳐 있다.

1. **브라우저 MSW 목 상태가 페이지 메모리에만 있다 (해결)**
   - 인증 완료 기록이 `src/mocks/` 모듈 변수에 있어서, 주소를 붙여넣어 페이지를 새로 불러오면 초기 상태(인증 전)로 돌아간다.
   - `/gift`([FundingGiftProofContainer](../../src/widgets/funding/FundingGiftProofContainer.tsx))는 `giftVerification`이 없으면 `/share/{shareKey}` 상세로 replace한다.
2. **`/share/{shareKey}` 서버 컴포넌트 조회가 서버 MSW에 잡히지 않는다 (미해결)**
   - 페이지의 `serverApi` 요청이 `instrumentation.ts`의 msw/node를 거치지 않고 실서버 `api.botem.me`로 간다.
   - 실서버는 목 키를 모르니 `FUNDING_002`를 돌려주고, 페이지는 `notFound()`를 호출한다.
   - `not-found.tsx`가 `/`로 replace하고, `proxy.ts`가 로그인 사용자를 `/`에서 `/home`으로 보낸다.

재현 순서 (Playwright `framenavigated`):
`/share/mock-share-key-13/gift` → `/share/mock-share-key-13` → `/home`

## 배제한 가설

- **proxy가 `/share`를 막는다:** `/share`는 `matcher`에 없다.
- **dev 서버가 서버 MSW 코드 추가 전에 기동했다:** 3000번 포트 프로세스는 `instrumentation.ts`·`src/mocks/server.ts` 수정(11/22) 이후인 11/23에 기동했다.

## 결론 및 참고

- **원인 1 조치:** [mockGiftVerifications.ts](../../src/mocks/mockGiftVerifications.ts)가 인증 완료 기록을 브라우저 localStorage `botem-mock-completed-gift-verifications`에 펀딩 ID별로 저장한다.
  - 운영 빌드에서는 MSW 자체가 로드되지 않는다([MswProvider](../../src/lib/MswProvider.tsx)).
  - 처음 상태로 돌리려면 DevTools → Application → Local Storage에서 이 키를 지운다.
  - msw/node에는 localStorage가 없어 서버 조회는 항상 인증 전으로 응답한다. `/gift`는 브라우저에서만 조회하므로 영향이 없다.
  - 이 목을 단위 테스트에서 쓰면 jsdom localStorage가 같은 파일의 테스트끼리 공유되니 테스트마다 비운다.
- **원인 2는 미해결:** 서버 MSW가 왜 요청을 못 잡는지는 아직 조사하지 않았다. 로컬에서 `/share/{목 키}`로 시작하는 서버 렌더 화면은 이 문제가 풀리기 전까지 확인할 수 없다.
- **재현 팁:** 리다이렉트 체인은 브라우저에서만 보인다. 프로젝트의 `@playwright/test`를 `chromium.launch({ channel: "chrome" })`로 띄우면 Playwright 브라우저를 설치하지 않고 시스템 Chrome을 쓸 수 있다. `page.on("framenavigated")`로 이동 순서를, `page.on("request")`로 API 호출 여부를 찍는다.
