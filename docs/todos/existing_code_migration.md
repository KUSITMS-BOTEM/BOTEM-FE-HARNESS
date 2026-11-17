# 기존 코드를 새 TanStack Query 규칙으로 전환

## 배경

[tanstack_query.md](../../.claude/rules/tanstack_query.md)가 현업 피드백으로 신설되면서 중복 클릭 방지 방식이 바뀌었다. `useRef` 동기 잠금 → **클릭 즉시 optimistic `disabled` + `isPending`/`isLoading` 2중 방어**. 규칙은 신규 작성분부터 적용하고, 이미 `useRef` 잠금으로 구현된 코드는 이 todo로 이월한다.

## 할 일

`useRef` 잠금을 쓰는 mutation 버튼을 새 방식으로 전환한다. 확인된 후보:

- `src/widgets/product-request/WishRequestContainer.tsx` (`isSubmitting`)
- `src/widgets/user/NameEditContainer.tsx` (`isSavingRef`)
- `src/widgets/user/BirthdayEditContainer.tsx` (`isSavingRef`)
- `src/widgets/funding/FundingTransferGuideSheet.tsx` (`completeLockRef`)
- `src/widgets/home/PendingContributionBottomSheet.tsx` (`lockRef`)
- `src/widgets/recommended-product/RecommendedProductDetailContainer.tsx` (기존 규칙의 예시 구현)
- 연출 없는 경로의 연타 잠금: [learnings/prefetch_before_navigation_no_loading.md](../learnings/prefetch_before_navigation_no_loading.md) 해당 화면

위 목록은 `useRef` grep으로 추린 후보다. 모두가 mutation 버튼 잠금은 아니므로(예: `HomeFundingTab`의 `revealLockRef`) 전환 전에 파일별로 확인한다.

## 확인 사항

- 전환 전에 "`disabled` 반영 전 더블 클릭으로 요청이 두 번 나가는" 현상이 새 방식에서도 재현되는지 확인한다. [learnings/mutation_button_double_submit.md](../learnings/mutation_button_double_submit.md)는 `isPending`만으로 못 막았다고 기록했다. 재현되면 결과를 learnings에 갱신하고 규칙 재검토.
- 각 위젯의 기존 테스트(연타 시 `mutate` 1회 호출 검증)를 새 방식에 맞게 수정한다.
- 쿼리 키 정렬은 [query_key_convention_rollout.md](query_key_convention_rollout.md)에서 따로 다룬다.
