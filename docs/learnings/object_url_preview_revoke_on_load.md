# 파일 미리보기 objectURL — effect 안 setState 없이 useMemo 생성 + 이미지 로드 시 해제

> 작성일: 2026-11-19
> 브랜치: `feat/164-home-verify-banner`
> 결론: **objectURL은 `useMemo`로 만들고 `<img>`의 `onLoad`/`onError`에서 `revokeObjectURL`한다. effect cleanup에서 해제하면 StrictMode에서 미리보기가 깨진다.**

## 증상 / 문제

`AddImage`가 선택한 `File`의 미리보기 URL을 `useEffect` 안에서 `URL.createObjectURL` → `setPreviewUrl`로 만들고 있었다. 이 때문에 `react-hooks/set-state-in-effect` lint 경고를 `eslint-disable` 주석으로 막아야 했다.

## 원인 / 패턴

- 미리보기 URL은 `value`에서 바로 계산되는 값이라 state로 둘 필요가 없다. state가 없으면 effect 안에서 setState할 일도 없다.
- 가장 먼저 떠오르는 대안인 "`useMemo` 생성 + effect cleanup에서 해제"는 **개발 모드에서 미리보기를 깨뜨린다.**
  - StrictMode는 effect를 마운트 → 정리 → 재마운트 순서로 실행한다.
  - 정리 단계에서 URL이 해제되는데, `useMemo`는 캐시된 같은 URL을 그대로 돌려줘서 이미 해제된 URL로 렌더된다.
- 로드가 끝난 `<img>`는 URL을 해제해도 디코딩된 이미지가 화면에 남는다(MDN 권장 패턴). 그래서 해제 시점을 effect가 아니라 이미지 로드 완료로 옮긴다.

```tsx
const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
const revokePreviewUrl = () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
};

<Image
  src={previewUrl}
  alt=""
  fill
  unoptimized
  onLoad={revokePreviewUrl}
  onError={revokePreviewUrl}
/>;
```

## 배제한 가설

- **`FileReader.readAsDataURL`**: 비동기 콜백 안의 setState는 lint 규칙에 걸리지 않는다. 하지만 큰 사진은 base64 문자열이 수 MB가 돼 비효율적이다.
- **파일 선택 핸들러(`onChange`)에서 URL 생성**: `value`를 부모가 제어하고 있어서, 부모가 값을 바꾸거나 초기화하면 미리보기가 따라가지 못한다.

## 결론 및 참고

- 감수한 점: 렌더 중에 URL을 만들기 때문에, StrictMode 이중 렌더(개발 모드)나 로드 전에 `value`가 바뀌는 경우 해제되지 않은 URL이 1개쯤 남을 수 있다. 파일 참조 정도의 크기라 무시한다.
- 테스트: jsdom에서는 이미지가 로드되지 않으므로 `fireEvent.load(img)` / `fireEvent.error(img)`로 해제를 검증한다.
- 적용: [src/widgets/funding/AddImage.tsx](../../src/widgets/funding/AddImage.tsx), 테스트 [AddImage.test.tsx](../../src/widgets/funding/__tests__/AddImage.test.tsx)
