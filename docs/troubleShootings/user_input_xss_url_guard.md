# 사용자 입력 XSS 점검과 상품 링크 URL 검증 보강

- 분류: 트러블슈팅
- 날짜: 2026-11-15
- 관련: 이슈 #119, `feat/119-input-xss-prevention`, `src/widgets/wish/WishDetailContainer.tsx`, `src/utils/isValidUrl.ts`, `.claude/rules/code_style.md`

## 문제 상황

TextField·TextArea 등 사용자 입력 컴포넌트에 XSS 방지 처리가 필요하다고 보고 이슈를 열었다. 처음 계획은 입력 컴포넌트마다 DOMPurify 같은 살균 처리를 넣는 것이었다.

## 과정

- 입력 컴포넌트(TextField·TextArea·Combobox·Profile 등)와 사용처를 전수 조사했다. `dangerouslySetInnerHTML`·`innerHTML`·`eval`은 `src`에 한 건도 없었다(테스트 코드의 `innerHTML` 읽기만 존재). React는 `{value}`를 자동 이스케이프하므로 텍스트 렌더링 경로는 이미 안전했다.
- DOMPurify는 사용자 HTML을 렌더링할 때 쓰는 도구라 지금 코드에는 필요 없고, 2026년에 우회 취약점 권고가 여러 건 나와 도입하면 버전 관리 부담만 생긴다고 판단해 도입하지 않았다.
- 입력 시점에 문자열을 살균하는 안도 버렸다. 사용자가 입력한 `&`·`<`가 변형되고, 서버와 화면에서 이중 인코딩이 생긴다. XSS 방지는 출력 시점에 하는 게 맞다.
- 실제 위험은 URL이었다. 상품 링크는 사용자가 입력하고 서버가 `productUrl`로 돌려주는데, `window.open(wish.productUrl)`에 그대로 들어가 `javascript:` 스킴을 막을 곳이 없었다. 이는 HTML 살균 라이브러리로도 막을 수 없다.
- 입력 쪽은 이미 막혀 있었다. AddWishBottomSheet는 `isValidUrl`(http/https만 허용), WishRequestContainer는 `isCoupangProductUrl`(https + 쿠팡 호스트 완전 일치)을 쓰고 있었다. 그래서 계획했던 새 유틸 `isSafeHttpUrl`은 만들지 않고 기존 `isValidUrl`을 재사용했다.

## 해결

- `WishDetailContainer.tsx`: 판매처 클릭 시 `isValidUrl(wish.productUrl)`이 참일 때만 `window.open`을 호출한다.
- `isValidUrl.test.ts`에 `javascript:`·`data:` 스킴 케이스를, `WishDetailContainer.test.tsx`에 정상 링크는 열리고 `javascript:` 링크는 열리지 않는 케이스를 추가했다.
- `code_style.md`에 「XSS 방지 (사용자 입력)」 섹션을 추가했다: 입력 시점 살균 금지, `dangerouslySetInnerHTML` 금지(꼭 필요하면 DOMPurify 3.4.13 이상), 사용자 입력·서버 URL은 `isValidUrl`로 검증, 새 입력 컴포넌트 점검.

## 개선 결과

| 지표                                             | 개선 전                | 개선 후                | 측정 도구                                      |
| ------------------------------------------------ | ---------------------- | ---------------------- | ---------------------------------------------- |
| `javascript:` productUrl로 판매처 클릭 시 동작   | `window.open` 호출됨   | 호출되지 않음          | Vitest (`WishDetailContainer.test.tsx`)        |
| 관련 단위 테스트(isValidUrl·WishDetailContainer) | 해당 케이스 없음       | 2파일 16개 통과        | `pnpm exec vitest run --project unit` (1회)    |
| 번들 크기 영향                                   | 해당 없음              | 의존성 추가 없음       | 미측정 (`pnpm build` 전후 비교로 확인 가능)    |

실제 브라우저에서의 `javascript:` 실행 여부는 직접 재현하지 않았다. 코드 경로상 위험하다는 판단과 단위 테스트로 확인했다.

## 남은 한계

- `productImageUrl`을 `<Image src>`에 넣는 곳은 URL 검증을 적용하지 않았다. 현대 브라우저가 `img`의 `javascript:`를 실행하지 않아 위험이 낮다고 봤다.
- CSP 헤더(`next.config`)는 이번 범위에서 제외했다. 방어를 한 겹 더 쌓는 별도 이슈로 검토할 수 있다.
- 백엔드가 `productUrl` 저장 시 스킴을 검증하는지는 확인하지 않았다.
