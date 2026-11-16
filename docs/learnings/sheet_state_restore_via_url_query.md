# 시트 위에 띄운 페이지에서 뒤로 왔을 때 시트를 다시 여는 법 — URL 쿼리 + 복원 시 슬라이드 끄기

> 작성일: 2026-11-16
> 브랜치: `feat/127-home-api-update`
> 결론: **시트 열림 상태는 컴포넌트 state가 아니라 URL 쿼리(`/home?menu=open`, 닫힘은 쿼리 없음)에 `replace`로 둔다. 복원으로 열릴 때는 시트 등장 슬라이드를 꺼야 "두 번 닫히는" 것처럼 보이지 않는다.**

## 증상 / 문제

1. 홈의 내 메뉴 시트(`MyMenuSheet`)에서 프로필(`/my/profile`)로 이동했다가 뒤로 오면 메뉴가 닫혀 있었다. 시트가 `HomeContainer`의 `useState`로 열리는데, 페이지 이동 시 홈이 언마운트됐다가 다시 마운트되면서 state가 `false`로 시작했기 때문이다.
2. URL로 복원하게 고친 뒤에는, 프로필에서 `<`를 누르면 "슬라이드로 닫혔다가 다시 돌아오는" 것처럼 보였다. `history.back()`은 한 번만 불렸다. 그런데 메뉴 시트도 `CloseSheet`(= `OpenSheet`)라 오른쪽에서 들어오는 시트여서, 프로필이 오른쪽으로 빠진 직후 메뉴가 같은 방향에서 다시 슬라이드해 들어왔다.

## 원인 / 패턴

- **상태 위치:** URL 쿼리에 두면 뒤로가기 기록에 상태가 붙는다. 프로필로 `push`하는 순간 URL이 이미 `/home?menu=open`이라, 뒤로가기하면 그대로 그 URL로 돌아온다.
  - 열기·닫기는 `router.replace(…, { scroll: false })`로 한다. `push`를 쓰면 메뉴를 여닫을 때마다 기록이 쌓여서 홈을 나가려면 뒤로가기를 여러 번 눌러야 한다.
  - sessionStorage나 Zustand 플래그는 뒤로가기 기록과 따로 움직인다. 다른 경로로 홈에 들어왔을 때도 메뉴가 열리지 않게 하려면 언제 지울지를 직접 관리해야 해서 쓰지 않았다.
- **Suspense 필수:** `useSearchParams`를 쓰는 부분은 `<Suspense>`로 감싼다. prerender되는 라우트에서 Suspense 경계가 없으면 prod 빌드가 실패한다(dev에서는 재현되지 않는다).
  - 근거: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`
  - 사례: `src/widgets/home/HomeContainer.tsx`
- **복원 시 슬라이드 끄기:** 마운트 시점에 이미 `menu=open`이면 복원으로 판단하고(`useState(isOpen)`), `OpenSheet`의 `slideInOnOpen={false}`로 framer `initial`을 끈다(`initial={false}`). 사용자가 한 번 닫으면 복원 플래그를 내려서, 다음에 열 때는 다시 슬라이드한다.
  - 사례: `src/widgets/home/HomeMyMenuSheet.tsx`
- **페이지 퇴장 슬라이드:** App Router는 이동하는 즉시 이전 페이지를 언마운트해서 exit 애니메이션을 붙일 수 없다. 헤더 `<`는 `isClosing` state로 `x: "100%"`까지 애니메이션한 다음 `onAnimationComplete`에서 `router.back()`을 호출한다.
  - 브라우저 뒤로가기나 iOS 스와이프는 브라우저가 처리하는 이동이라 이 방식이 적용되지 않는다.
  - 사례: `src/widgets/user/MyProfileContainer.tsx`
  - `cacheComponents`(Activity로 이전 페이지를 숨겨서 보관하는 기능)를 켜면 이 전제가 바뀐다. 그때는 `isClosing`이 남아 있지 않은지 다시 확인해야 한다.

## 배제한 가설

- "`onAnimationComplete`가 두 번 불려서 `router.back()`이 두 번 실행된다": Playwright로 `history.back`을 감싸서 세어보니 매번 1회였다.
- 애니메이션 측정 함정: framer-motion은 transform을 Web Animations API로 재생할 수 있다. 그러면 `element.style.transform`에는 `translateX(100%) → none`만 찍히고 중간값이 남지 않아서, 애니메이션이 없는 것처럼 보인다. 프레임별로 측정할 때는 `getComputedStyle(el).transform`을 써야 한다.

## 결론 및 참고

- 시트·드롭다운 위에서 다른 페이지로 갔다가 돌아올 때 상태를 복원해야 하면 URL 쿼리를 쓴다. 다른 시트에 적용할 때도 같은 3가지를 맞춘다: `replace` 사용, Suspense로 감싸기, 복원 시 등장 애니메이션 끄기.
- 메뉴에서 친구(`/friends`)로 갔다가 돌아와도 같은 방식으로 메뉴가 복원된다.
