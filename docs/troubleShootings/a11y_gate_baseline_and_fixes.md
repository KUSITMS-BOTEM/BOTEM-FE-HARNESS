# 접근성 위반을 측정하고 고친 뒤, PR마다 막는 자동 검사로 묶기

- 분류: 트러블슈팅
- 날짜: 2026-12-01
- 관련: 이슈 #280, 브랜치 `feat/280-a11y-improvement`, `e2e/a11y.ts`, `eslint.config.mjs`, `.storybook/preview.tsx`, `.github/workflows/ci.yml`(`storybook-a11y`), `src/lib/RouteAnnouncer.tsx`

## 문제 상황

- `maximumScale: 1`·`userScalable: false`로 화면 확대가 막혀 저시력 사용자가 글자를 키울 수 없었다.
- 마감일·생일을 고르는 날짜 휠(`DateWheelSheet`)은 터치·마우스로만 움직여 키보드로는 날짜를 고를 수 없었다.
- 모든 페이지의 문서 제목이 같아 페이지를 이동해도(송금 완료 화면 포함) 스크린리더가 아무것도 읽지 않았다.
- 접근성 규칙(`.claude/rules/accessibility.md`)은 사람이 지키는 것이라, 새 코드가 위반을 다시 들여와도 막을 장치가 없었다. Storybook a11y는 `todo`(보고만), jsx-a11y는 `eslint-config-next`가 켜는 몇 개 규칙뿐이었고, E2E에는 접근성 검사가 없었다.

## 과정

1. **고치기 전에 네 가지 도구로 기준선을 쟀다.** 게이트를 먼저 켜면 기존 위반 때문에 모든 PR이 막혀서, 건수를 보고 고칠 범위를 정했다.
2. **색 대비는 범위에서 뺐다.** Storybook 위반 노드 155개 중 92개가 색 대비였고, 주 버튼(흰 글자 / `#ff6200`, 3.0:1)처럼 Figma와 동기화되는 브랜드 토큰에서 나왔다. 디자인이 바뀌는 수정은 하지 않기로 해서 이 규칙만 끄고 결정 문서로 넘겼다([decisions/a11y_color_contrast_excluded.md](../decisions/a11y_color_contrast_excluded.md)). 같은 이유로 13px 이름 입력칸은 글자를 키우지 않고, 16px로 그린 뒤 13px 크기로 줄여 iOS 자동 확대를 막았다.
3. **페이지 이동 안내**: 페이지별 문서 제목을 주는 것이 Next 기본 방식이지만, 제목이 카카오톡 인앱 브라우저 상단에 보여 쓰지 않았다. 새 페이지의 `h1`을 숨은 live region으로 읽는 `RouteAnnouncer`를 만들었다. 이 방식은 페이지마다 `h1`이 있어야 해서 전 경로를 조사했고, 직접 연 경로 기준 18개 화면에 `h1`이 없었다([learnings/route_change_not_announced_same_title.md](../learnings/route_change_not_announced_same_title.md)).
4. **날짜 휠**: 열마다 `role="spinbutton"`과 방향키를 붙였더니 Tab으로 포커스하는 순간 휠이 띠에서 어긋났다. `overflow: hidden` 컨테이너가 포커스 때문에 스크롤된 것이라 `overflow: clip`으로 막았다([learnings/focus_scrolls_overflow_hidden_container.md](../learnings/focus_scrolls_overflow_hidden_container.md)).
5. **jsx-a11y 12건**을 하나씩 봤다. 실제로 틀린 것은 1건(`<p role="progressbar">`)뿐이었다. 나머지는 WAI-ARIA 캐러셀 패턴, 딤 클릭 닫기(키보드는 Esc), 포커스를 지키는 `onMouseDown`, 시트를 열 때 포커스를 옮기는 `autoFocus`처럼 의도된 코드였다. 규칙을 통째로 끄지 않고 줄 단위로 이유를 남겨 끄거나, 컴포넌트 prop에 넘기는 `autoFocus`만 `ignoreNonDOM`으로 제외했다.
6. **Storybook `a11y.test: "error"`만으로는 PR이 막히지 않는다.** CI가 `vitest --project unit`만 돌리기 때문이다. Playwright 이미지에서 `--project storybook`을 돌리는 `storybook-a11y` 잡을 추가했다.

## 해결

- **확대 허용**:
  - `src/app/layout.tsx`에서 `maximumScale`·`userScalable` 제거. 320px 폭(WCAG 1.4.10 Reflow 기준)에서 주요 8개 화면에 가로 스크롤이 없는 것을 확인했다.
  - `src/app/globals.css`의 `body { touch-action: pan-x pan-y }`가 iOS 핀치 줌을 따로 막고 있어 `manipulation`으로 바꿨다. 더블탭 확대만 계속 막는다.
  - `SenderNameInput`(13px)은 input만 16px로 그리고 `scale(0.8125)`로 줄였다. 폭은 지금처럼 숨은 13px 글자가 정한다. Storybook(390px)에서 input 영역이 13px 기준과 0.01px 안으로 같은 것을 Playwright로 쟀다.
- **날짜 휠 키보드**: `src/components/DateWheelSheet.tsx`
  - 열마다 `spinbutton`과 `aria-valuetext`("12월")를 둔다.
  - ↑/↓는 한 칸, PageUp/PageDown은 5칸, Home/End는 처음·끝으로 이동한다. 값은 `clampDate`를 거쳐 최소·최대 날짜를 지킨다.
  - 키보드로 포커스했을 때만 선택 항목에 링이 보인다.
- **상태 변화 안내**:
  - `src/lib/RouteAnnouncer.tsx`가 페이지를 이동하면 `h1`을 읽는다.
  - `Header` 제목은 `h1`으로 바꿨다. `Title`에는 `as="h1"`을 추가했다. 홈·롤링페이퍼 상세·개인정보·비회원 친구 프로필에는 `sr-only` `h1`을 넣었다.
  - `DepositConfirmSheet`는 토스트를 조건부로 마운트하던 것을 늘 마운트하도록 바꿨다. 첫 안내가 새로 생긴 live region에 들어가 읽히지 않던 문제다.
- **기존 위반 수정**:
  - 숨은 파일 input에 이름을 붙였다(`AddImage`·`AssetSlot`). `AddImage`에는 Tab에서 빠지도록 `tabIndex={-1}`도 줬다.
  - `SelectBox`가 이름과 보이는 글자 사이의 공백 때문에 어긋나던 것을 고쳤다.
  - `ProgressBar`의 `aria-labelledby`를 필수 prop으로 바꿨다.
  - 숨긴 음성 재생기에 `inert`를 줬다.
  - 친구 목록 스크롤 영역을 포커스할 수 있게 했다.
  - 위시·추천·상품 요청·롤링페이퍼·개인정보 화면에 `main`을 넣었다.
- **자동 검사 게이트**:
  - `eslint.config.mjs`에 jsx-a11y recommended를 적용했다.
  - `.storybook/preview.tsx`에서 `test: "error"`로 바꾸고 `color-contrast`만 껐다. CI에는 `storybook-a11y` 잡을 추가했다.
  - `e2e/a11y.ts`에 `expectNoA11yViolations`를 만들어 E2E 스펙 7개의 26개 화면에서 호출한다. soft 단언이라 한 화면이 실패해도 흐름은 끝까지 진행된다.

## 개선 결과

| 지표                                     | 개선 전                   | 개선 후                                                             | 측정 도구                                                       |
| ---------------------------------------- | ------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------- |
| jsx-a11y recommended 위반                | 12건 (9개 파일)           | 0건 (실제 수정 1, prop `autoFocus` 제외 3, 줄 단위 사유 비활성화 8) | ESLint 9 + eslint-plugin-jsx-a11y 6.10.2                        |
| Storybook axe 실패 스토리 (색 대비 포함) | 88 / 358                  | — (색 대비 제외로 기준 변경)                                        | Storybook 10 addon-a11y + Vitest browser(Chromium)              |
| Storybook axe 실패 스토리 (색 대비 제외) | 32 / 358 (위반 노드 63)   | 0 / 358                                                             | 같음                                                            |
| E2E 화면별 axe 위반 (색 대비 제외)       | 26개 화면 중 24개         | 0개                                                                 | @axe-core/playwright 4.14.1, Playwright Chromium, MSW 개발 서버 |
| `h1` 없는 화면                           | 18개 (직접 연 경로 기준)  | 0개 (로그인 33개 경로 + 비로그인 랜딩·개인정보·친구 프로필)         | Playwright로 경로별 시트 밖 `h1` 개수 조사                      |
| `main` 랜드마크 없는 화면                | 미측정(조사 전 `h1`만 셈) | 0개 (로그인 33개 경로)                                              | 같음                                                            |
| 페이지 이동 시 스크린리더 안내           | 없음                      | 새 페이지 `h1` 낭독 ("친구", "내 프로필", "민재의 펀딩")            | Playwright로 live region 문구 확인                              |

Lighthouse 접근성 점수 (`lighthouserc.mock.json`의 MSW 빌드, `onlyCategories=accessibility`, 페이지당 1회 — 접근성 점수는 실행마다 바뀌지 않는다)

| 페이지          | 개선 전 | 개선 후 | 남은 감점      |
| --------------- | ------- | ------- | -------------- |
| `/`             | 93      | 100     | —              |
| `/home`         | 91      | 96      | color-contrast |
| `/friends`      | 89      | 95      | color-contrast |
| `/wish/request` | 92      | 100     | —              |
| `/my/profile`   | 93      | 100     | —              |
| `/funding/12`   | 94      | 100     | —              |
| `/share/12`     | 94      | 100     | —              |

- 개선 전에는 7개 페이지 모두 `meta-viewport`(확대 제한)로 감점됐다.
- `/share/12`는 서버 조회가 MSW를 거치지 않는 알려진 문제([learnings/msw_share_link_redirects_home.md](../learnings/msw_share_link_redirects_home.md))가 있다. 그래서 실제 공유 상세 화면이 아닌 화면을 쟀을 수 있다.

## 남은 한계

- **색 대비**: 주 버튼·브랜드 텍스트·placeholder·에러 문구가 WCAG AA(4.5:1)에 못 미치고, 자동 검사도 잡지 않는다. 디자인 논의 대상이다([decisions/a11y_color_contrast_excluded.md](../decisions/a11y_color_contrast_excluded.md)).
- **iOS 확대 실기기 점검**: 핀치 줌 허용과 이름 입력칸 자동 확대가 사라졌는지는 미측정이다. 데스크탑 에뮬레이션으로는 재현되지 않는다. 확인 방법: iPhone Safari에서 화면을 두 손가락으로 확대해 보고, 롤링페이퍼 편지 쓰기의 보낸 사람 이름 입력칸을 눌러 화면이 확대되지 않는지 본다.
- **VoiceOver 실기기 점검**: 펀딩 참여 → 송금 흐름은 미측정이다. Playwright 접근성 트리와 live region 문구로만 확인했다. 확인 방법: iOS 설정 > 손쉬운 사용 > VoiceOver를 켜고, 공유 링크 → 보태기 → 송금 안내 → 완료 화면까지 스와이프와 이중 탭으로 진행한다. 각 화면 진입 시 제목이 읽히는지, 날짜·금액 조작이 되는지, 토스트가 읽히는지 본다.
- **BottomSheet 본문**: 글만 있는 긴 본문을 키보드로 스크롤할 수 없다. 일괄 `tabIndex`는 모든 시트에 빈 Tab 정지를 만들어 넣지 않았고, `Max` 스토리에서만 규칙을 껐다. 실제로 그런 시트가 있는지는 미확인이다.
- **E2E 검사 범위**: 스펙이 거치는 26개 화면만 검사한다. 새 화면은 스펙에 `expectNoA11yViolations`를 추가해야 잡힌다([testing_guide.md](../../.claude/rules/testing_guide.md)).
