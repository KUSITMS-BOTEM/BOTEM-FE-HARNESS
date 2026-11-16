# 캐러셀 첫 카드의 무한 루프 모션이 처음 진입할 때만 멈춰 있다

> 작성일: 2026-11-16
> 브랜치: `ui/135-home-funding-card-status`
> 결론: **조상 `AnimatePresence initial={false}`는 첫 렌더 자손 전체의 마운트 애니메이션을 막는다. 루프 영역만 `PresenceContext.Provider value={null}`로 떼어 낸다**

## 증상 / 문제

홈 펀딩 카드의 대기 루프(흔들림·홀로그램·반짝임, `repeat: Infinity`)가 홈에 처음 들어왔을 때는 돌지 않았다. 카드를 탭해 phase가 바뀌거나 캐러셀로 다음 카드로 넘어간 뒤에는 정상적으로 돌았다.

## 원인 / 패턴

- `FundingCardCarousel`이 카드를 `<AnimatePresence initial={false}>`로 감싸고 있다. 첫 카드가 슬라이드 인 없이 바로 보이게 하려는 설정이다.
- framer-motion은 presence 컨텍스트의 `initial === false`를 보고 첫 렌더 자손의 마운트 애니메이션을 막는다(`isInitialAnimationBlocked`). 이 경우 `animate` 값이 처음부터 적용된 채 시작한다. 확인 위치: `framer-motion/dist/es/motion/utils/use-visual-state.mjs`, `use-visual-element.mjs`.
- 키프레임 배열 + `repeat: Infinity` 루프는 마운트 애니메이션으로 시작되므로, 막히면 마지막 키프레임에 멈춘다. 이후 `animate` prop이 바뀌어야 비로소 돈다.
- `initial`은 AnimatePresence의 첫 렌더에만 적용된다. 그래서 나중에 마운트되는 카드(페이지 넘김)는 정상이었다.

## 배제한 가설

- 마운트 뒤 `useEffect(() => setMounted(true), [])`로 `animate`를 켜는 방법: 동작은 하지만 `react-hooks/set-state-in-effect` lint 에러가 난다.

## 결론 및 참고

- 루프 영역(`FundingCardCompleteFx`, `FundingCardExpiredFx`)의 최상단을 `<PresenceContext.Provider value={null}>`로 감싼다. `PresenceContext`는 `framer-motion`의 공개 export다.
- 감싼 영역 안에는 `exit` 애니메이션이 없어야 한다. 카드 슬라이드의 `exit`은 바깥 `motion.div`에 있어서 영향이 없다.
- `AnimatePresence initial={false}` 아래에 무한 루프 모션을 새로 넣을 때 같은 문제가 생긴다.
