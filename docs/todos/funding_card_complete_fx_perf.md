# 완료 카드 상시 모션 성능 측정

## 배경

홈 펀딩 캐러셀의 완료 카드(`FundingCardCompleteFx`)는 글로우(`blur-[17px]`), 리플, 스파클, 홀로 밴드 등 모션 요소 10여 개가 `repeat: Infinity`로 계속 돈다. 완료 카드가 여러 장이면 뷰포트 밖 카드의 루프도 함께 돌고, `fxPaused`는 시트가 열렸을 때만 멈춘다. 저사양 모바일에서 프레임이 떨어질 가능성이 있지만 **아직 측정하지 않았다(`미측정`)**.

- 관련 파일: `src/widgets/home/FundingCardCompleteFx.tsx`, `src/widgets/home/fundingCardFxMotion.ts`, `src/widgets/home/FundingCardCarousel.tsx`

## 할 일

- 측정: 완료 카드를 3장 이상 둔 홈 화면에서 Chrome DevTools Performance(모바일 CPU 4x~6x 스로틀)로 FPS·Long Task·Layers(합성 레이어 수)를 기록하고, React DevTools Profiler로 불필요한 리렌더 여부를 확인. 가능하면 실기기(iOS Safari·저사양 Android)도 확인
- 문제가 확인되면 해결: 활성 카드만 `animate`를 켜기(`FundingCardCarousel`에서 활성 여부 전달), 뷰포트 밖 카드의 루프 정지, 큰 blur 레이어 대체, `will-change` 검토 등 측정으로 확인된 병목에만 적용
- 문제가 없으면 측정 수치만 남기고 이 문서를 닫는다
- 개선했다면 같은 도구로 다시 측정해 [troubleShootings/](../troubleShootings/README.md)에 `문제 → 과정 → 해결 → 전후 수치(+측정 도구)`로 기록
