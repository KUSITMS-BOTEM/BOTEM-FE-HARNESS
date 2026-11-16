# 하단 고정 버튼(BottomCTA)에 등장 모션을 주면 버튼이 화면 하단이 아닌 엉뚱한 위치에 붙는다

> 작성일: 2026-11-16
> 브랜치: `ui/135-home-funding-card-status`
> 결론: **`transform`이 있는 조상은 `position: fixed`의 기준을 뷰포트에서 자신으로 바꾼다. fixed 요소 자체가 아니라 그 안쪽 내용만 움직인다**

## 증상 / 문제

`FundingRevealEmptyView`의 하단 버튼에 아래에서 올라오는(`y: 40 → 0`) 등장 모션을 넣으려 했다. `BottomCTA`(`fixed inset-x-0 bottom-0`)를 `motion.div`로 감싸면 버튼이 뷰포트 하단에서 떨어진다.

## 원인 / 패턴

- CSS 명세상 `transform`(·`filter`·`perspective`)이 `none`이 아닌 조상은 fixed 자손의 containing block이 된다. framer-motion의 `y`·`scale` 애니메이션은 `transform`을 쓰므로 그대로 해당된다.

## 결론 및 참고

- `BottomCTA`는 그대로 두고, children으로 넣는 버튼 묶음을 `motion.div`(`flex flex-col gap-2 *:w-full`)로 감싸 그 안쪽만 움직인다.
- 이렇게 하면 버튼 위 흰 그라데이션과 배경은 처음부터 보인다. 함께 움직여야 하면 `BottomCTA`에 모션 prop을 받도록 확장해야 한다.
- 같은 이유로 `BottomSheet`, `Dialog`처럼 fixed로 띄우는 요소의 조상에도 transform 모션을 걸지 않는다.
