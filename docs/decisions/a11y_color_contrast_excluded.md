# 접근성 자동 검사에서 색 대비를 빼고, 디자인이 바뀌는 접근성 수정은 이번 범위에서 제외한다

> 작성일: 2026-12-01

## 맥락

- 이슈 #280에서 axe(Storybook·E2E)와 jsx-a11y로 PR마다 접근성을 자동 검사하기로 했다.
- 도입 전에 측정해 보니, Storybook에서 위반 노드 155개 중 92개가 색 대비(`color-contrast`)였다. 대부분 브랜드·시맨틱 토큰 자체에서 나온다.

  | 건수 | 조합                                                 | 대비 (기준 4.5:1) | 쓰이는 곳                 |
  | ---- | ---------------------------------------------------- | ----------------- | ------------------------- |
  | 22   | 흰 글자 / `#ff6200` (fill-brand)                     | 3.0               | 주 버튼·CTA·뱃지          |
  | 15   | `#d45000` / `#fff0eb` (text-brand / fill-brand-weak) | 3.82              | 약한 브랜드 버튼·뱃지     |
  | 13   | `#9e9e9e` / 흰 배경                                  | 2.67              | 입력칸 placeholder        |
  | 7    | `#d45000` / 흰 배경                                  | 4.24              | 텍스트 버튼·브랜드 텍스트 |
  | 6    | `#e47983` / 흰 배경                                  | 2.85              | 입력칸 에러 문구          |
  | 5    | 흰 글자 / `#f04452`                                  | 3.71              | 위험 버튼                 |

  원본 측정 데이터는 [troubleShootings/a11y_gate_baseline_and_fixes.md](../troubleShootings/a11y_gate_baseline_and_fixes.md)에 있다.

- 토큰은 Figma에서 동기화된다([design_token_sync_pipeline.md](design_token_sync_pipeline.md)). 코드에서만 색을 바꾸면 Figma와 어긋나고, 주 버튼 색을 바꾸면 서비스 인상이 바뀐다.
- 화면 확대 제한을 풀면 13px인 편지지 보낸 사람 이름 입력칸([SenderNameInput](../../src/widgets/letter-paper/SenderNameInput.tsx))에 포커스할 때 iOS가 화면을 자동으로 확대한다. 막으려면 입력칸 글자가 16px 이상이어야 하는데, 그대로 키우면 디자인이 바뀐다.
- 팀 결정: 디자인이 바뀌는 수정은 이번 작업에서 하지 않는다.

## 결정

- axe 검사(Storybook `.storybook/preview.tsx`, E2E `e2e/a11y.ts`)에서 `color-contrast` 규칙만 끈다. 나머지 규칙은 모두 오류로 막는다.
- SenderNameInput은 입력 글자를 16px로 그리고 0.8125배(13/16)로 줄여 13px 외형을 유지한다. 디자인을 바꾸지 않고 iOS 자동 확대를 막는다.
- 위 색 조합은 디자이너와 따로 논의할 항목으로 넘긴다.

### 2026-12-02 갱신 — E2E는 알려진 조합만 허용

- E2E(`e2e/a11y.ts`)는 `color-contrast`를 다시 켜고, 알려진 토큰 조합(`KNOWN_LOW_CONTRAST`)에 해당하는 위반만 걸러 낸다. 목록 밖 조합은 실패한다. Storybook은 그대로 끈다. addon-a11y는 결과를 색 조합으로 걸러 낼 수 없다.
- 켜고 처음 돌렸을 때 나온 위반 중 상당수는 토큰이 아니라 그리는 도중의 색이었다. framer-motion은 `reducedMotion`에서도 opacity 페이드를 남겨 두고, 클릭한 버튼에는 hover 색이 남는다. 그래서 검사 직전에 마우스를 치우고, 끝이 있는 애니메이션이 끝날 때까지 기다린다.
- 위 표 6개에 더해, E2E 화면(스펙 7개, 26개 화면)에서 확인된 토큰 조합 4개를 목록에 넣었다.

  | 화면 수 | 조합                                                        | 쓰이는 곳                     |
  | ------- | ----------------------------------------------------------- | ----------------------------- |
  | 1       | `#ff6200` / `#fff0eb` (fill-brand / fill-brand-weak)        | 공개 화면 칩                  |
  | 1       | `#fc298a` / `#ffeef2` (fill-pink / fill-pink-weak)          | 공개 화면 칩                  |
  | 1       | `#00a1e2` / `#ecf5fb` (fill-blue / fill-blue-weak)          | 공개 화면 칩                  |
  | 2       | `#808080` / `#f7f7f7` (text-quaternary / fill-neutral-weak) | 값을 고르기 전 SelectBox 안내 |

## 근거

- 색 대비를 켠 채로 게이트를 걸면 토큰을 바꾸기 전까지 거의 모든 PR이 실패한다. 그러면 게이트를 끄거나 무시하게 돼 다른 규칙까지 효과가 없어진다.
- 한 규칙만 끄면 나머지(label, 이름, 키보드 접근, aria 오용 등)는 지금 바로 회귀를 막을 수 있다.
- 감수한 점:
  - 저시력 사용자에게 주 버튼 글자 대비가 WCAG AA에 못 미친다.
  - 새로 추가되는 색 대비 문제는 Storybook에서 잡지 못한다. E2E가 거치는 화면에서는 목록 밖 조합으로 잡힌다(2026-12-02 갱신).

## 버린 대안

- **토큰 값을 코드에서 직접 조정**: Figma와 어긋나고 디자인 결정 없이 브랜드 색이 바뀐다.
- **색 대비만 경고로 두기**: Storybook a11y는 `test`를 스토리 결과 전체에 `todo`/`error` 한 단계로만 정할 수 있어, 한 규칙만 경고로 둘 수 없다. 색 대비 현황은 Storybook 접근성 패널과 Lighthouse 점수로 계속 볼 수 있다.
- **확대 제한을 유지**: 저시력 사용자가 화면을 확대할 수 없다(WCAG 1.4.4). 입력칸 하나의 자동 확대보다 피해가 크다.

## 영향

- 토큰이 바뀌어 위 조합이 AA를 넘으면, Storybook의 `color-contrast` 비활성화를 지우고 E2E의 `KNOWN_LOW_CONTRAST`에서 해당 조합을 뺀다.
- 디자인 논의 결과 이름 입력칸이 16px 이상이 되면 SenderNameInput의 축소(`scale`) 처리를 지운다.
- [accessibility.md](../../.claude/rules/accessibility.md)의 「접근성 범위를 의도적으로 제외하면 decisions에 기록」 규칙에 따른 기록이다.
