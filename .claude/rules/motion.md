---
description: 디자인팀이 정해주지 않은 모션·인터랙션의 기본 기준
paths:
  - "src/components/**/*.tsx"
  - "src/widgets/**/*.tsx"
  - "src/hooks/**/*.ts"
---

# Motion

## 우선순위

1. **디자인팀이 알려준 모션·디자인이 1순위다.** 값이 있는 곳에는 이 문서를 적용하지 않는다.
2. 디자인팀이 따로 정해주지 않은 부분에만 이 문서를 적용한다. 정해졌는지 확실하지 않으면 사용자에게 먼저 확인한다.
3. **디자인팀이 이 문서로 적용한 부분의 모션·디자인 값을 전달하면, 해당하는 곳을 일괄로 모두 디자인팀 값으로 교체한다.** 일부만 바꾸고 남기지 않는다. 이 문서의 해당 항목도 함께 지운다.

아래 「디자인 미정 모션」을 적용한 코드에는 교체 대상을 찾을 수 있게 주석을 남긴다: `// motion-fallback: {항목명}` (`grep -rn "motion-fallback" src`). 「기본 인터랙션」은 모션값을 새로 만드는 게 아니라 표시하지 않는다.

- 이 문서에 없는 모션은 임의로 추가하지 않는다.
- 시간·곡선은 `tokens.css`의 `--duration-*`·`--ease-*`를 먼저 쓴다. 아래에 적은 값은 토큰에 없는 것만이다.

## 이미 구현된 모션

아래는 이 문서로 덮어쓰지 않는다. 원본은 코드이며, 모션을 추가·변경하면 이 표도 함께 고친다. 근거가 「코드」인 항목은 코드에 디자인팀·Figma 출처가 적혀 있지 않은 것이라, 바꾸기 전에 사용자에게 확인한다.

### 공통 전환·인터랙션

| 대상                       | 값                                                          | 위치 (`src/`)                                                                            | 근거                     |
| -------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------ |
| 바텀시트 진입              | 딤 450ms standard → 50ms 뒤 시트 spring `bounce 0.25`·550ms | `components/BottomSheet.tsx`                                                             | 디자인팀                 |
| 바텀시트·딤 퇴장           | 300ms `[0.3, 0, 1, 1]` (토큰 `--ease-exit`와 값이 다름)     | `components/BottomSheet.tsx`                                                             | 디자인팀                 |
| 다이얼로그 진입            | 400ms standard, 50ms 지연, scale `0.95`(제안값) → 1 + 딤    | `components/Dialog.tsx`, `app/globals.css`                                               | 토큰 (닫힘은 디자인 TBD) |
| 화면 퇴장·진입 슬라이드    | 300ms `easeOut`                                             | `components/effects/PageExitMotion.tsx`                                                  | 코드                     |
| 화면 첫 등장 (제목 → 필드) | 제목 300ms 뒤 450ms, 필드 800ms 뒤 400ms, standard          | `widgets/payout-account/PayoutAccountForm.tsx`, `widgets/auth/ProfileCheckContainer.tsx` | Figma 모션 토큰          |
| 시트 안 단계 등장          | 제목 150ms 뒤 450ms, 입력 400ms 뒤 400ms, standard          | `widgets/funding/*Sheet.tsx`, `widgets/letter-paper/LetterWriteSheet.tsx`                | 코드                     |
| 펀딩 사연·공약 교대        | 5초마다, 진입 400ms standard / 퇴장 300ms, 이동 24px        | `widgets/funding/FundingMessage.tsx`                                                     | Figma                    |
| 토스트 등장·퇴장           | 200ms `easeOut`, scale 0.5·y 8px                            | `components/ToastMessage.tsx`                                                            | 코드                     |
| 숫자 입력 칸               | 200ms `easeOut`                                             | `components/NumberFieldGroup.tsx`                                                        | 코드                     |
| 홈 세그먼트 전환           | 300ms standard                                              | `widgets/home/SegmentControl.tsx`                                                        | 코드                     |
| 홈 카드 넘기기             | 400ms standard, 가운데·흐린 자리 간 이동                    | `widgets/home/FundingCardCarousel.tsx`                                                   | 코드                     |
| 음성 자막 줄               | 200ms standard                                              | `widgets/letter-paper/LiveCaption.tsx`                                                   | 코드                     |
| 롤링페이퍼 휠 스냅         | spring `stiffness 260`·`damping 30`, 놓은 속도 이어받음     | `widgets/rolling-paper/RollingPaperWheel.tsx`                                            | 코드                     |

### 연출·로딩

| 대상                                   | 값                                           | 위치 (`src/`)                                                                                                    | 근거             |
| -------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------- |
| 롤링페이퍼 열기                        | 총 1.65초(모임 → 쉼 → 펼침), 퇴장 낙하 1.1초 | `widgets/rolling-paper/rollingPaperMotion.ts`                                                                    | 디자인팀         |
| 선물 공개                              | 7초, 1회                                     | `components/effects/RevealMotion.tsx`                                                                            | Figma            |
| 펀딩 완료 화면·자랑 카드               | 1.15초에 카드 등장, 3.41초에 버튼            | `widgets/funding/FundingCompleteView.tsx`, `FundingBragCard.tsx`                                                 | Figma            |
| 펀딩 결과 사진·컨페티                  | 사진 3.29초 타임라인 + spring                | `widgets/funding/fundingResultMotion.ts`                                                                         | 코드             |
| 입금 확인                              | 2초, 1회                                     | `components/effects/DepositConfirmedAnimation.tsx`                                                               | Figma            |
| 깜짝 선물 지갑                         | 29.97초 반복                                 | `widgets/funding/SurpriseGiftWallet.tsx`                                                                         | Figma            |
| 펀딩 진행 선물상자                     | 2초 반복(6px 부유, 물결)                     | `widgets/funding/FundingProgressGraphic.tsx`                                                                     | Figma            |
| 대표 마크 연출(첫 화면·신청 완료·인증) | Figma 키프레임 반복                          | `components/effects/hero-motion/`                                                                                | Figma            |
| 플로팅 메뉴 딤·`+` 회전                | 딤 페이드(Framer 기본값), 아이콘 45° 회전    | `widgets/home/FloatingButton.tsx`                                                                                | 코드             |
| 선물상자 흔들림·열림                   | 2초 반복                                     | `components/effects/GiftAnimation.tsx`                                                                           | 코드             |
| 빈 화면 그림                           | 4초 반복                                     | `components/effects/EmptyIllustration.tsx`, `WishSearchIllustration.tsx`                                         | 코드 / Figma     |
| 잠김 화면                              | 6초 반복                                     | `components/effects/LockedMotion.tsx`                                                                            | 코드             |
| 홈 펀딩 카드 효과                      | 대기 3.2초 반복, 터짐 1.75초, 누름 0.58초    | `widgets/home/fundingCardFxMotion.ts`                                                                            | 코드             |
| 홈 빈 상태 사진 줄                     | 초당 30px 흐름                               | `widgets/home/PlaceholderMarqueeRow.tsx`                                                                         | 코드             |
| 로딩 점·스켈레톤·음성 파형             | 1.2초 · 1.5초 · 0.9초 반복                   | `components/LoadingAnimation.tsx`, `components/skeleton/ShimmerBar.tsx`, `widgets/letter-paper/WaveformBars.tsx` | Figma(점) / 코드 |

## 기본 인터랙션

- **JS 부드러운 스크롤**: `scrollIntoView`·`scrollTo`의 `behavior: "smooth"`는 CSS와 달리 모션 줄이기 설정을 따르지 않는다. [usePrefersReducedMotion](../../src/hooks/usePrefersReducedMotion.ts)이 참이면 `"auto"`로 바꾼다.
- **누름 피드백**: 누를 수 있는 요소는 모두 누른 상태가 보여야 한다. 새 방식을 만들지 말고 `Satets`(`group`) 또는 `active:scale-95`를 쓴다.

## 디자인 미정 모션

| 항목명          | 대상                  | 기준                                                                                                                                                                                                                                                                                                  |
| --------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `menu`          | 플로팅 메뉴 등장·퇴장 | 트리거 버튼 쪽을 `transform-origin`으로 scale 0.95 + 투명도. `--duration-state`, 등장 `--ease-standard` / 퇴장 `--ease-exit`. 들어온 경로로 나간다                                                                                                                                                    |
| `dialog-exit`   | 다이얼로그 닫힘       | 등장의 역방향(투명도·`--scale-dialog`, 딤 함께). `--duration-exit` · `--ease-exit`                                                                                                                                                                                                                    |
| `sheet-drag`    | 시트 끌어서 닫기      | 손가락을 1:1로 따라간다. 위로는 저항(rubber-band). 놓으면 투영 위치(`현재 + 속도(px/s) × 0.5`)가 시트 높이 절반을 넘을 때 닫고, 아니면 기존 시트 스프링으로 복귀. 닫힘은 기존 퇴장 값                                                                                                                 |
| `toast-swipe`   | 토스트 밀어서 닫기    | 들어온 방향(아래)으로 밀면 닫힌다. 손가락을 1:1로 따라가고, 이동 30px 또는 속도 500px/s를 넘으면 닫고, 아니면 튕김 없이 복귀. 버튼(실행 취소 등)이 있는 토스트는 끌지 않는다                                                                                                                                                                         |
| `card-velocity` | 홈 펀딩 카드 스와이프 | 드래그를 놓은 속도를 이어받는 스프링(`bounce 0.2`·0.4초에 해당하는 `stiffness 247`·`damping 25`. duration 기반 스프링은 속도를 무시한다). 버튼·키보드 넘기기는 기존 값 유지. 끄는 동안 가운데 카드만 1:1로 따라가고, 90px을 넘으면 손을 떼기 전에 넘긴다. 넘길 카드가 없는 방향으로는 움직이지 않는다 |

## 제스처 공통

- 애니메이션 중에도 다시 잡을 수 있어야 하고, 현재 화면의 위치에서 이어 움직인다. 전환 중 입력을 막지 않는다.
- 닫는 제스처는 기존 닫기와 같은 `onClose` 경로를 타고, 닫을 수 없는 상태에서는 제스처도 닫지 않는다.
- 제스처는 보조 수단이다. 버튼·키보드(Esc)로도 같은 동작이 가능해야 한다.
- 시트의 드래그는 내부 스크롤과 충돌하지 않게 헤더(손잡이)에서만 시작한다. `touch-action`은 [mobile_first.md](mobile_first.md)를 따른다.
- 모션 줄이기 설정이면 이동·확대를 빼고 투명도 전환만 한다. 손가락을 따라가는 이동은 유지하고, 놓은 뒤 튕김은 없앤다.
