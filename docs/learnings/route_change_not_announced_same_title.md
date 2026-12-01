# 페이지를 이동해도 스크린리더가 아무것도 읽지 않는다

> 작성일: 2026-12-01
> 브랜치: `feat/280-a11y-improvement`
> 결론: **Next App Router의 기본 안내는 `document.title`이 바뀔 때만 읽는다. 모든 페이지가 같은 제목이면 이동이 전혀 안내되지 않는다. 제목을 바꿀 수 없으면 새 페이지의 `h1`을 live region으로 직접 읽어 준다**

## 증상 / 문제

- VoiceOver를 켜고 홈 → 친구 → 펀딩 상세로 이동해도 아무 안내가 없다. 송금을 마치고 완료 화면으로 넘어가도 마찬가지다.
- 포커스가 이전 위치(또는 `body`)에 남아 사용자는 화면이 바뀌었는지 알 수 없다.

## 원인 / 패턴

- Next는 `app-router-announcer`(`aria-live="assertive"`)를 자동으로 넣는다. 이동이 끝나면 `document.title`을, 없으면 첫 `h1`을 읽는데, **이전에 읽은 값과 같으면 읽지 않는다**(`node_modules/next/dist/client/components/app-router-announcer.js`).
- 보탬은 루트 `metadata.title` 하나("보탬 | 작게 보태는 선물 펀딩")를 모든 페이지가 써서, 제목이 한 번도 바뀌지 않는다.
- 페이지별 제목을 주면 해결되지만, 문서 제목은 카카오톡 인앱 브라우저 상단 바에 그대로 보인다. 화면에 보이는 문구를 바꾸지 않기로 해서 쓰지 않았다.

해결: [RouteAnnouncer](../../src/lib/RouteAnnouncer.tsx)를 루트 레이아웃에 둔다.

- `usePathname`이 바뀌면 시트(`<dialog>`) 밖의 첫 `h1`을 찾아 숨은 live region에 넣는다.
- 데이터를 받은 뒤에야 제목이 그려지는 페이지가 있어, `h1`이 없으면 `MutationObserver`로 `h1`이 생기거나 다시 이동할 때까지 기다린다. 시간 제한을 두면 응답이 느린 화면에서 안내가 빠진다.
- 첫 진입은 스크린리더가 페이지를 처음부터 읽으므로 건너뛴다. StrictMode에서 effect가 두 번 돌아도 같은 경로면 건너뛰어 잘못 읽지 않는다.
- 같은 문구로 다시 이동해도 읽히도록 `key`를 바꿔 노드를 새로 끼운다.

이 방식은 **페이지마다 `h1`이 정확히 하나 있어야** 동작한다. 처음 조사했을 때 33개 경로 중 20개 이상에 `h1`이 없었다.

- 공통 `Header`의 제목(`<p>`)을 `h1`으로 바꿨다(제목이 비어 있으면 렌더하지 않음).
- `Title`에 `as="h1"` 옵션을 추가했다(랜딩).
- 화면에 제목 글자가 없는 홈·롤링페이퍼 상세·개인정보·비회원 친구 프로필에는 `sr-only` `h1`을 넣었다.

## 배제한 가설

- **Next가 App Router에서 이동 안내를 안 한다**: 안내 컴포넌트는 있고, 제목이 같아서 건너뛸 뿐이다.

## 결론 및 참고

- 새 페이지를 만들면 `h1`이 하나인지 확인한다. Header에 `title`을 주거나, 본문 큰 제목을 `h1`으로 둔다. E2E axe 검사(`page-has-heading-one`)가 일부 화면에서 잡아 준다.
- 문서 제목을 페이지별로 바꾸기로 하면 RouteAnnouncer는 지운다. 남겨 두면 Next 기본 안내와 두 번 읽힌다.
- 관련 결정: [decisions/a11y_color_contrast_excluded.md](../decisions/a11y_color_contrast_excluded.md)(디자인이 바뀌는 수정 제외)
