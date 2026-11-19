# 펀딩 정보 입력 중 키보드 위에 뜨는 하단 CTA 숨기기

- 분류: 트러블슈팅
- 날짜: 2026-11-11
- 관련: 이슈 #77, 브랜치 `feat/77-funding-open-sheet-steps`, [FundingInfoStep.tsx](../../src/widgets/funding/FundingInfoStep.tsx), [BottomCTA.tsx](../../src/components/BottomCTA.tsx)

## 문제 상황

펀딩 정보 입력의 공약 단계부터 하단에 `BottomCTA`(`다음`)가 `fixed`로 떠 있다. 모바일에서 목표 금액·사연·공약에 입력하려고 키보드가 올라오면 CTA가 키보드 위에 그대로 남아, 입력 중인 필드와 화면을 가렸다. 디자인 팀이 "키보드가 올라오면 CTA를 숨기고, 키보드가 내려가면 다시 보여 달라"고 요청했다.

## 과정

- 요청을 "키보드가 올라온 상태를 어떻게 알아내는가"로 좁혔다. 웹은 키보드 열림·닫힘 이벤트를 주지 않고, 특히 iOS는 닫힘 이벤트가 없다. 앞서 마감일 단계를 만들 때도 같은 이유로 목표 금액 input의 blur를 키보드가 닫힌 시점으로 썼다 (이 브랜치의 `revealDeadline`).
- 검토했다가 버린 대안
  - **CTA의 z-index를 낮춰 키보드 뒤로 보내기**: 모바일 키보드는 OS가 그리는 화면이라 페이지의 z-index와 무관하다. 구조적으로 불가능하다.
  - **viewport의 `interactive-widget=overlays-content`**: 키보드가 콘텐츠를 밀어 올리지 않고 덮게 만들어 `fixed` 하단 요소가 키보드 뒤로 가는 효과를 낸다. 하지만 앱 전체(`layout.tsx`)의 키보드 동작이 바뀌어 입력 중인 필드가 키보드에 가릴 수 있고, 지원 브라우저도 갈린다. 이 CTA 하나를 위한 변경으로는 범위가 너무 크다.
  - **`visualViewport` 높이 변화 감지**: 키보드가 보이는 영역을 줄이는 것을 이용한다. 실제 키보드 유무와 가장 가깝지만 iOS 키보드·외장 키보드·확대 등 케이스에 따라 값이 달라 불안정하고, jsdom에서 테스트하기도 어렵다.
- 채택: **텍스트 입력 필드의 focus·blur**. 기존 blur 트리거와 같은 방식이라 일관되고, 기기별 분기 없이 jsdom 테스트로 검증할 수 있다.
- 날짜 input은 키보드가 아니라 기기 캘린더를 열기 때문에 제외해야 한다. `SelectBox`의 date input은 아이콘 위에 포개진 투명 input이라 focus가 잡혀도 키보드가 없다.
- "모바일 환경에서만"이라는 요청은 JS 기기 판별 대신 CSS `pointer-coarse:`(터치 기기) variant로 처리했다. 데스크탑에서는 키보드가 화면을 가리지 않으므로 CTA를 그대로 둔다.
- 숨김 방식은 CTA를 언마운트하지 않고 클래스만 토글한다. 언마운트하면 다시 나타날 때 등장 모션(opacity+y)이 반복되는데, 디자인 쪽에서 숨김·표시는 모션 없이 즉시를 원했다.

## 해결

`FundingInfoStep` 루트에서 포커스 이벤트를 받아 `isTyping` 상태를 두고, 입력 중일 때만 `BottomCTA`에 터치 기기 전용 숨김 클래스를 붙인다.

```tsx
const TEXT_ENTRY_SELECTOR = 'textarea, input:not([type="date"])';

const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
  setIsTyping(event.target.matches(TEXT_ENTRY_SELECTOR));
};

<div onFocus={handleFocus} onBlur={() => setIsTyping(false)} ...>
  ...
  <BottomCTA className={cn(isTyping && "pointer-coarse:hidden")}>
```

- React의 `onFocus`·`onBlur`는 버블링되므로 루트 한 곳에서 모든 필드를 처리한다.
- 필드 사이를 이동하면 blur 직후 focus가 이어져 한 번의 배치 업데이트로 처리되어 CTA가 깜빡이지 않는다.
- 테스트(`FundingInfoStep.test.tsx`): 텍스트 필드에 포커스하면 숨김 클래스가 붙고 blur하면 빠진다, 날짜 input 포커스에서는 붙지 않는다. jsdom은 미디어 쿼리를 평가하지 못하므로 클래스 유무만 검증한다.

## 개선 결과

| 지표                    | 개선 전               | 개선 후                    | 측정 도구                                        |
| ----------------------- | --------------------- | -------------------------- | ------------------------------------------------ |
| 모바일 입력 중 CTA 노출 | 키보드 위에 계속 노출 | 입력 중 숨김, blur 후 복귀 | 단위 테스트(클래스 토글)만 확인, 실기기 `미측정` |

- 측정 조건: Vitest + jsdom. 실제 키보드가 올라오는 iOS Safari·Android Chrome 실기기에서는 아직 확인하지 못했다.
- 측정 방법: 실기기에서 공약 단계까지 진행해 각 필드에 포커스했을 때 CTA가 사라지는지, "완료" 버튼과 바깥 탭으로 닫았을 때 다시 나타나는지 확인한다.

## 남은 한계

- iOS에서 키보드를 아래로 내리는 동작으로 닫았는데 포커스가 필드에 남아 있으면 blur가 발생하지 않아 CTA가 계속 숨어 있을 수 있다. 실기기 확인이 필요하고, 문제가 되면 `visualViewport` 변화를 보조 신호로 추가하는 방안을 검토한다.
- 판단 기준이 "키보드 상태"가 아니라 "텍스트 필드 포커스"라서, 외장 키보드를 쓰는 터치 기기에서도 CTA가 숨는다.
- CTA는 시트 안에서 `fixed`인데 시트가 슬라이드하는 동안 부모에 `transform`이 걸려 위치 기준이 달라질 수 있다. 시트가 다 열린 뒤에는 정상일 것으로 보지만 실기기에서 보지 못했다.
