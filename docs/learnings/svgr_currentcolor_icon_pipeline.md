# SVGR + SVGO currentColor 아이콘 파이프라인

> 작성일: 2026-09-06
> 브랜치: `ui/10-common-ui`
> 결론: **단색 아이콘은 `.svg?react` + SVGO 일괄 currentColor, 다색 아이콘은 별도 svgr 인스턴스로 분리**

## 증상 / 문제

아이콘을 `import x from './x.svg'` (URL) → `<img src={x}>` 로 쓰면 `color` 를 상속받지 못해
hover/selected 등 상태별 재색상이 불가능. SolidButton/TextButton 에서 아이콘을 `ReactNode` 로만
받고 실제 아이콘 세트는 미뤄뒀던 것을 이번에 정리.

## 원인 / 패턴

### 1. `.svg?react` + SVGO convertColors

`vite-plugin-svgr` 는 `?react` 접미사가 붙은 import만 React 컴포넌트로 변환하고,
접미사 없는 `.svg` import 는 그대로 URL 문자열 → 기존 코드 안 깨지는 opt-in.

SVGO `preset-default` 의 `overrides: { convertColors: { currentColor: true } }` 로
모든 fill/stroke 색을 `currentColor` 로 치환 → 인라인 SVG 가 부모 `text-*` 색 상속.

**함정:** `vite-plugin-svgr@5` 는 기본적으로 `@svgr/plugin-jsx` 만 태운다. `svgoConfig` 를 줘도
`@svgr/plugin-svgo` 가 없으면 **조용히 무시**된다 (에러 없음, 색 그대로 통과). 반드시:

- `@svgr/plugin-svgo` devDependency 설치
- `svgrOptions.plugins: ['@svgr/plugin-svgo', '@svgr/plugin-jsx']` 명시 (config.plugins 가 caller.defaultPlugins 를 덮음)

### 2. SVGO는 import마다 재실행된다

SVGO 는 빌드/HMR 시 매번 도는 in-memory 변환. **소스 `.svg` 파일에 색을 수동으로 박아도
다음 import 때 `currentColor:true` 규칙이 다시 덮어씀.** "일괄 true + 파일 수동 편집" 은 유지 안 됨.

### 3. 다색 아이콘은 파이프라인 분리로 예외 처리

`WavyCheckM.svg`(녹색 원 + 흰 체크)에 일괄 currentColor 를 태우면 두 색이 하나로 무너짐.
→ `src/assets/icons/multicolor/` 로 옮기고, `include`/`exclude` 로 스코프한 **별도 svgr 인스턴스**에서
`convertColors.currentColor` 를 빼고, 소스에 직접 `currentColor`(변수 부분) / 고정색(`white`) 명시.

vite.config.ts 에 svgr 인스턴스 2개 (multicolor 먼저, 일반은 `exclude: '**/icons/multicolor/**'`).

### 4. 테스트 영향

`<img>` → 인라인 `<svg>` 로 렌더 결과가 바뀌면서 `container.querySelector('img')` 기반 단정이
전부 깨진다. 아이콘을 쓰는 컴포넌트/그 상위 컴포넌트/쇼케이스 테스트까지 연쇄 (`Checkbox` → `CheckboxGroup`).
`?react` import 는 Vitest 에서도 동작한다 (vite.config.ts 의 plugins 가 test 와 공유되므로).

## 결론 및 참고

- 단색 아이콘: `import Icon from '@/assets/icons/X.svg?react'` → `<Icon className="text-... size-4" />`
- 다색 아이콘: `@/assets/icons/multicolor/X.svg?react`, 소스에 색 직접 명시
- TS 타입: `tsconfig.app.json` `types` 에 `"vite-plugin-svgr/client"`
- 아이콘 렌더 테스트 단정은 `querySelector('svg')` (인라인 SVG)
- 설정: [vite.config.ts](../../vite.config.ts) svgr 인스턴스 2개
