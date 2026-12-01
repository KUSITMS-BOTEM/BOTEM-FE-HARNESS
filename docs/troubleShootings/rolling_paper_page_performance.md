# 롤링페이퍼 상세의 편지 사진을 업로드 때 축소

- 분류: 최적화
- 날짜: 2026-12-01
- 관련: 이슈 #283, 브랜치 `refactor/283-rolling-paper-page-performance`, `src/utils/resizeImage.ts`, `src/hooks/mutations/contribution/useContributionRequestBuilder.ts`

## 문제 상황

`/rolling-paper/[rollingPaperId]`의 편지 사진은 94~124px 슬롯(편지지 확대 전후)에 보이는데, 참여자가 고른 원본을 그대로 올리고 그대로 받았다. 백엔드는 사진을 5MB까지 받고 `photoUrl`은 저장한 파일을 가리킨다. 느린 모바일망에서는 편지지가 뜬 뒤에도 사진 자리가 오래 비어 있게 된다.

## 과정

기준 커밋 `75c83b0`, MSW production 빌드, `/rolling-paper/12`.

1. **Lighthouse 기본 측정(`simulate`, 3회 중앙값)**: Performance 75, LCP 5,084ms, FCP 1,242ms, TBT 282ms, CLS 0, 첫 화면 JS 435KB. LCP 요소는 편지 사진이었다.
2. **외부 사진은 병목이 아니었다**: `picsum.photos`를 차단해도 LCP 5,127ms로 같았다.
3. **`devtools`의 FCP 5.1s는 측정 빌드에서만 생긴다**: MSW 빌드는 `MswProvider`의 `ssr: false` 때문에 서버 HTML 본문이 비어 있다.
4. **페이지 전용으로 뺄 JS는 보이지 않았다**: `unused-javascript` 139KB는 React·Sentry, 목 코드, framer-motion, Next 청크였다.
5. **휠 조작에는 문제가 보이지 않았다**: Playwright(headless Chromium)에서 CPU 4배·6배 감속으로 드래그 6회·확대 3회를 3번씩 반복해 프레임 간격 최대 33ms, long task 0건이었다. 지표를 따로 확인한 6배 1회에서 223ms long task가 한 번 있었지만 재현되지 않았다.
6. **사진 비용은 Lighthouse로 잴 수 없었다**: 목 사진을 12MP 합성 JPEG(3.5MB) 2장으로 바꿨는데 `simulate`에서 37ms, `devtools`에서 124ms에 받은 것으로 기록됐다. MSW 서비스워커를 거친 요청에는 감속이 적용되지 않았다.
7. **대역폭 제한 프록시로 측정**: `next start` 앞에 공유 대역폭 1.6Mbps·응답 지연 150ms 프록시를 두고 Playwright로 사진이 모두 뜨는 시각을 쟀다.

버린 대안:

- **`next/image` 최적화**: 기존 사진에도 적용되지만 참여자의 개인 사진이 Vercel에 캐시되고, 상품 이미지와 무료 변환 한도를 함께 쓴다([product_image_optimization.md](../decisions/product_image_optimization.md)).
- **사진 `loading="eager"`**: 받는 양이 그대로다.

## 해결

- `src/utils/resizeImage.ts`: 긴 변이 1080px를 넘으면 canvas로 줄인다(품질 0.8). JPEG는 JPEG, PNG·WebP는 투명도를 지키려고 WebP로 만든다.
- 줄일 수 없거나, 실패했거나, 결과가 원본보다 크면 원본을 올린다.
- `useAttachmentUploader`가 사진을 올리기 전에 축소하고, 업로드 URL 발급의 `contentType`·`contentLength`는 축소한 파일에서 읽는다. 보탬 생성과 수정이 함께 적용된다.

## 개선 결과

| 지표 (3회 중앙값) | 개선 전 | 개선 후 | 측정 도구 |
| ----------------- | ------- | ------- | --------- |
| 편지지 표시 후 사진 2장이 모두 뜰 때까지 | 54,579ms | 6,446ms | Playwright + 1.6Mbps 프록시 |
| 페이지 이동 시작부터 사진 2장 표시까지 | 60,137ms | 12,129ms | 같음 |
| 사진 전송량(2장) | 7,028KB | 886KB | 프록시가 보낸 본문 크기 |
| 편지지 표시 시각 | 5,558ms | 5,594ms | 같음 (바꾸지 않은 구간) |

함수 출력(실제 `resizeImage`를 브라우저에서 실행):

| 입력 | Chromium | Playwright WebKit |
| ---- | -------- | ----------------- |
| JPEG 3024×4032, 3,514KB | 810×1080, 443KB | 810×1080, 505KB |
| EXIF 회전(orientation 6) JPEG | 방향 유지, 720×1080 | 같음 |
| 투명 PNG 2000×1500, 2,170KB | WebP 85KB, 투명 유지 | WebP 105KB, 투명 유지 |
| 600×400 JPEG, 깨진 파일 | 원본 그대로 | 원본 그대로 |

- 「개선 후」는 위 함수가 만든 443KB 파일을 같은 목 사진 자리에 넣고 잰 값이다. 상세 화면 코드는 바꾸지 않았다.
- 사진은 잡음으로 만든 합성 이미지다. 실제 사진의 압축률은 다르다.
- Lighthouse 개선 후 값은 재지 않았다. 위 6번 때문에 사진 크기 차이가 반영되지 않는다.

## 남은 한계

- **이미 올라간 사진은 그대로다.** 새로 올리는 사진에만 적용된다.
- **실기기 미검증.** iOS Safari·카카오톡 인앱의 방향 처리와 처리 시간은 `미측정`이다. 실제 Safari는 canvas로 WebP를 만들지 못해 PNG를 돌려줄 수 있고, 그 PNG가 원본보다 크면 원본이 올라간다.
- 긴 변이 1080px 이하인 사진은 용량이 커도 다시 압축하지 않는다.
- 움직이는 WebP·PNG가 1080px를 넘으면 첫 장면만 남는다.
- 업로드 전에 축소 시간이 더해진다(`미측정`).
- 직접 접속·새로고침은 JS → API 응답 뒤에야 편지지가 그려진다. 액세스 토큰이 메모리에만 있어 서버에서 미리 조회하지 않는다. 운영 빌드의 FCP·LCP는 `미측정`이다.
