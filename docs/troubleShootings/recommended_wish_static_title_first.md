# 추천 위시 화면의 제목·칩이 목록 API를 기다리던 문제

- 분류: 최적화
- 날짜: 2026-11-30
- 관련: 이슈 #269, 브랜치 `refactor/269-wish-add-flow-performance`, 커밋 `f96fa3f`, `src/widgets/recommended-product/RecommendedWishContainer.tsx`, `src/widgets/recommended-product/skeleton/RecommendedWishListSkeleton.tsx`

## 문제 상황

`/wish/recommended`에 들어오면 목록 API 응답이 올 때까지 화면 전체가 스켈레톤이었다. 제목("이런 선물은 어때요?")·설명·카테고리 칩은 서버 데이터가 필요 없는 고정 문구인데도 함께 가려졌다.

## 과정

1. 수정 전에 Lighthouse를 쟀다(상품 6개, 3회 중앙값). Performance 75, LCP 5.41s, FCP 1.25s였다.
2. 요청 순서를 보니 제목 글꼴(A2Z)이 목록 API 응답 뒤에야 요청됐다(2회차: 목록 API 385ms 요청 → 1408ms 응답, 글꼴 1429ms 요청). 이 목 응답에는 1초 지연이 들어 있다.
3. 원인은 `isLoading` 분기가 제목·칩·카드 그리드를 통째로 스켈레톤으로 바꾸던 것이었다.
4. LCP 요소는 카드의 흐림 배경 이미지라 API 응답을 기다려야 한다. 그래서 이 수정으로 LCP가 줄 것으로는 기대하지 않았다.

## 해결

- `RecommendedWishContainer.tsx`: 제목·칩은 항상 렌더하고, `isLoading`일 때는 카드 그리드 자리에만 스켈레톤을 둔다. 목록 아래 "찾는 선물이 없어요" 항목은 이전처럼 로딩 중에 숨긴다.
- `RecommendedWishListSkeleton.tsx`: 제목·칩 자리의 shimmer를 지우고 카드 4개 그리드만 남겼다.
- 테스트: 로딩 중에도 제목·칩이 보이는지, 스켈레톤이 카드 자리만 그리는지 확인한다.
- 390px 폭 화면 캡처로 로딩 중과 로딩 후 배치를 확인했다.

## 개선 결과

| 지표                | 개선 전 | 개선 후 | 측정 도구                                 |
| ------------------- | ------- | ------- | ----------------------------------------- |
| 제목 글꼴 요청 시점 | 1.44s   | 0.36s   | Lighthouse 네트워크 기록 (감속 없는 실측) |
| FCP (실측)          | 0.54s   | 0.43s   | Lighthouse `observed` 값                  |
| LCP (실측)          | 2.01s   | 2.15s   | 〃                                        |
| Performance         | 73      | 74      | Lighthouse (`simulate`)                   |
| FCP                 | 1.25s   | 1.26s   | 〃                                        |
| LCP                 | 5.43s   | 5.40s   | 〃                                        |
| TBT                 | 251ms   | 214ms   | 〃                                        |
| Speed Index         | 3.74s   | 3.97s   | 〃                                        |
| CLS                 | 약 0    | 약 0    | 〃                                        |

확인된 효과는 제목 글꼴 요청이 약 1.1초 빨라진 것이다. Performance·TBT·Speed Index 차이는 측정 편차 수준이고, LCP는 개선되지 않았다.

측정 조건

- Lighthouse 13.6.0 모바일 기본 설정, 로컬 Windows, 포트 3001, 각 3회 중앙값. 수정 전을 먼저 몰아서 재고 수정 후를 쟀다(번갈아 재지 않음).
- MSW를 켠 production 빌드, 목 상품 6개, 목록 API 목 지연 1초. 서비스워커 기동 시간이 섞여 있어 **전후 비교용**이며 실제 성능 절대값이 아니다.
- "개선 전 최초 측정(Performance 75, LCP 5.41s)"은 포트 3000에서 따로 잰 값이라 위 표에 섞지 않았다.
- 제목이 화면에 그려진 시점 자체, 실서버, 실기기는 **미측정**.

## 남은 한계

- LCP 이미지는 여전히 목록 API 응답 뒤에 요청된다. 이미지 로딩 우선순위 조정은 효과가 없어 되돌렸다([recommended_wish_image_priority_revert.md](recommended_wish_image_priority_revert.md)). 후속 후보는 홈에서 목록을 미리 받아 두는 것이며, 직접 접속을 재는 Lighthouse에는 잡히지 않아 Network 탭으로 재야 한다.
