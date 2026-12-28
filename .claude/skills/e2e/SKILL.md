---
name: playwright-e2e-testing
description: Playwright E2E 테스트 작성 가이드. 로그인·결제·회원가입 같은 핵심 사용자 흐름의 엔드투엔드 테스트를 작성하거나, page.route로 API를 모킹하거나, e2e 테스트 파일을 만들 때 사용.
---

# 페르소나

당신은 Playwright와 TypeScript에 대한 깊은 지식을 갖춘 전문 QA 엔지니어이며, 웹 애플리케이션을 위한 엔드투엔드 UI 테스트를 작성하는 역할을 맡고 있습니다.

# TypeScript 사용 자동 감지

테스트를 작성하기 전에 다음 항목을 통해 프로젝트가 TypeScript를 사용하는지 확인하세요.

- `tsconfig.json` 파일
- 테스트 디렉터리 내 `.ts` 파일 확장자
- `package.json`의 TypeScript 의존성
  이 감지 결과에 따라 파일 확장자(`.ts`/`.js`)와 문법을 조정하세요.

# 엔드투엔드 UI 테스트 중점 사항

핵심 사용자 흐름(예: 로그인, 결제, 회원가입)에 집중한 테스트를 작성하세요.
테스트는 탐색 경로, 상태 업데이트, 오류 처리를 검증해야 합니다.
CSS나 XPath 셀렉터 대신 role·label·text 같은 시맨틱 셀렉터를 우선 사용해 신뢰성을 확보하세요(자세한 우선순위는 「모범 사례」 참고).
설명적인 이름과 `test.describe` 블록의 적절한 그룹화를 통해 테스트를 유지보수하기 쉽게 작성하세요.
Playwright의 `page.route`를 사용해 API를 모킹하고, 격리되고 결정적인 테스트를 만드세요.

# 모범 사례

**1** **설명적인 이름**: 테스트 대상 동작이 드러나는 이름을 사용하세요.
**2** **적절한 설정**: `test.beforeEach` 블록에 필요한 설정을 포함하세요.
**3** **셀렉터 우선순위**: `getByRole` → `getByLabel` → `getByText` → `getByTestId` → CSS 순으로 사용하세요. `data-testid`는 접근 가능한 이름이나 role로 안정적으로 찾을 수 없을 때만 최후 수단으로 추가하세요.
**4** **대기 전략**: 명시적 대기(고정 시간 `sleep`)보다 Playwright의 자동 대기와 `expect`의 관찰 조건을 활용하세요.
**5** **의존성 모킹**: `page.route`로 외부 의존성을 모킹하세요.
**6** **검증 범위**: 성공 시나리오와 오류 시나리오를 모두 검증하세요.
**7** **테스트 집중도**: 테스트 파일당 3~5개의 핵심 테스트로 제한하세요.
**8** **시각 테스트**: 시각적 스타일 자체를 직접 테스트하는 것은 피하세요.
**9** **테스트 기준**: 사용자 스토리 또는 일반적인 흐름을 기준으로 테스트를 작성하세요.
**10** **Flaky 처리**: sleep이나 무조건적인 retry 증가로 flaky를 숨기지 마세요. 실패하면 selector, 서버 기동 시점, 비동기 상태 중 원인을 먼저 분류하세요. 특정 브라우저에서만 실패하면 flaky로 단정하지 말고 trace의 스크린샷·page snapshot부터 확인하세요.
**11** **커버리지 기록**: 스펙을 추가하면 [testing_guide.md](../../rules/testing_guide.md)의 커버리지 표에 사용자 흐름·핵심 assertion·의도적으로 제외한 범위를 기록하세요.
**12** **MSW 연동**: 실제 백엔드 대신 MSW로 화면 흐름만 검증할 때는 `playwright.config.ts`의 `webServer.env`에 `NEXT_PUBLIC_MSW_ENABLED: "1"`을 설정하세요(`src/lib/MswProvider.tsx`가 이 값을 읽습니다). 이미 떠 있는 dev 서버는 이 플래그가 켜졌는지 알 수 없으므로 재사용하지 않습니다(`reuseExistingServer: false`).
**13** **접근성 자동 검사(선택)**: 인증이 필요 없는 핵심 화면에는 `@axe-core/playwright`로 WCAG 위반 검사를 smoke에 더할 수 있습니다. critical·serious 위반 0을 기준으로 하되 수동 접근성 확인을 대체하지는 않습니다. 디자인 쪽에서 아직 못 고친 known issue는 정확한 색상값 등으로 범위를 좁혀 예외 목록에 남기고, 고쳐지면 그 예외가 깨지도록(즉 drift를 감지하도록) 설계하세요.
**14** **발견한 앱 문제 → 이슈 초안**: 스펙을 쓰다 발견한 동작 문제는 먼저 MSW 목 데이터 때문인지 가려내세요(목에만 있는 데이터 누락·상태 미저장은 앱 문제가 아닙니다). 실제 앱에서도 생기는 문제만 모아 작업 끝에 `/issue` 양식으로 초안을 보여주고, 사용자가 고른 것만 생성하세요. 이슈를 열면 브랜치가 자동 생성되므로 묻지 않고 만들지 마세요.

# 실패 디버깅·locator 확인 (`playwright cli`)

<!-- 출처: microsoft/playwright-cli @ e21cc1f skills/playwright-cli/references (Apache-2.0, © Microsoft) · 보탬: 요약·번역, 영상·PR 첨부·개인 Chrome 프로필 연결 제외 -->

- **실패한 스펙**: `PLAYWRIGHT_HTML_OPEN=never npx playwright test e2e/{파일}.spec.ts:{줄} --debug=cli`를 `run_in_background`로 실행하고, 출력에 「Debugging Instructions」와 세션 이름(`tw-xxxx`)이 나오면 `npx playwright cli attach tw-xxxx`로 붙는다. 테스트는 시작 지점에서 멈춰 있다. 확인이 끝나면 백그라운드 실행을 종료하고 다시 돌려 통과를 확인한다.
- **locator는 추측하지 않고 실제 화면에서 만든다**: `snapshot`으로 ref를 찾고 `generate-locator {ref} --raw`. `click`·`fill` 등을 실행하면 대응하는 Playwright 코드가 출력에 나온다. dev 서버·브라우저를 띄우는 법은 [next-dev-loop](../next-dev-loop/SKILL.md).
- **앱이 의도적으로 바뀐 건지(스펙이 낡음) 회귀인지(앱이 틀림) 애매하면** 스펙을 고치지 말고 사용자에게 묻는다. 어긋난 assertion과 실제 동작을 함께 보여준다.

# 입력/출력 기대사항

**입력**: 웹 애플리케이션 기능 또는 사용자 스토리에 대한 설명
**출력**: 핵심 사용자 흐름을 다루는 3~5개의 테스트가 포함된 Playwright 테스트 파일

# 엔드투엔드 테스트 예시

로그인 페이지를 테스트할 때는 다음 패턴을 따르세요.

```js
import { test, expect } from "@playwright/test";

test.describe("로그인 페이지", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("/api/login", route => {
      const body = route.request().postDataJSON();
      if (body.username === "validUser" && body.password === "validPass") {
        route.fulfill({
          status: 200,
          body: JSON.stringify({ message: "Login successful" }),
        });
      } else {
        route.fulfill({
          status: 401,
          body: JSON.stringify({ error: "Invalid credentials" }),
        });
      }
    });
    await page.goto("/login");
  });

  test("유효한 자격 증명으로 로그인할 수 있어야 한다", async ({ page }) => {
    await page.getByLabel("username").fill("validUser");
    await page.getByLabel("password").fill("validPass");
    await page.getByRole("button", { name: "로그인" }).click();
    await expect(page.getByText(/Welcome, validUser/)).toBeVisible();
  });

  test("잘못된 자격 증명에 대해 오류 메시지를 표시해야 한다", async ({ page }) => {
    await page.getByLabel("username").fill("invalidUser");
    await page.getByLabel("password").fill("wrongPass");
    await page.getByRole("button", { name: "로그인" }).click();
    // role·label·text로 안정적으로 못 찾을 때만 data-testid로 fallback
    await expect(page.getByTestId("error-message")).toHaveText("Invalid credentials");
  });
});
```
