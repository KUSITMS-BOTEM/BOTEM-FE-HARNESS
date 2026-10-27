# SVG를 React 컴포넌트로 쓰려면 Next(Turbopack)·Vitest(Vite) 양쪽에 svgr을 따로 설정해야 한다

> 작성일: 2026-10-27

## 맥락

`docs/design.md`의 아이콘 파이프라인 문서는 `import Icon from '.../X.svg?react'`로 svg를 React 컴포넌트처럼 불러 쓰는 규칙을 이미 전제하고 있었지만, 실제로는 어디에도 구성돼 있지 않았다. `TextButton` 컴포넌트가 이 패턴을 쓴 최초의 코드였는데, `pnpm build`(Next/Turbopack)와 `pnpm test`(Vitest) 양쪽에서 `.svg?react` import가 실패했다.

처음에는 "예전 Vite 프로젝트 하네스를 그대로 가져오다 보니 svgr 관련 문서가 남았을 뿐, Next.js에는 이 문제가 없지 않나"라는 가설이 있었다. 확인해보니 틀렸다 — Next.js(Turbopack)도 Vite와 동일하게 `.svg` import를 기본적으로 URL/정적 에셋으로 처리하고, React 컴포넌트로 쓰려면 Vite와 마찬가지로 svgr 계열 로더가 별도로 필요하다(Next 공식 문서 `turbopack.rules`에 `@svgr/webpack` 예시가 그대로 있음).

## 결정

- **Next.js 빌드**: `next.config.ts`의 `turbopack.rules`에 `"*.svg": { loaders: ["@svgr/webpack"], as: "*.js" }` 추가.
- **Vitest**: Vite 기반 러너이므로 Next용 `@svgr/webpack`을 그대로 못 쓴다. `vitest.config.ts`의 `unit` 프로젝트에 `vite-plugin-svgr`(Vite 플러그인)을 추가.
- **타입**: 루트에 `svg.d.ts`를 만들어 `vite-plugin-svgr/client`가 제공하는 `declare module "*.svg?react"` 타입을 `/// <reference>`로 가져온다(`next-env.d.ts`·`vitest.shims.d.ts`와 같은 위치·패턴).

## 근거

- 두 빌드 도구(Turbopack/Next, Vite/Vitest)가 서로 다른 번들러라 로더 생태계가 분리돼 있다 — 하나의 패키지로 양쪽을 커버할 수 없다. `@svgr/webpack`은 webpack 계열 로더 인터페이스라 Turbopack의 `loaders` 옵션에서 재사용 가능하지만 Vite 플러그인 체계와는 다른 축이다.
- `vite-plugin-svgr`은 기본값이 `?react` 접미사가 있을 때만 컴포넌트로, 없으면 기존 URL 동작을 유지한다 — `design.md`가 이미 정해둔 `?react` 컨벤션과 그대로 맞는다. 별도 옵션 튜닝이 필요 없었다.
- `docs/design.md`에 기록된 "다색 아이콘은 별도 svgr 인스턴스로 일괄 치환 제외" 같은 세부 규칙도 이 두 설정 위에서 성립하므로, 설정을 걷어내는 대신 실제로 연결하는 쪽을 선택했다.

## 버린 대안

- **svgr 관련 문서·컨벤션을 전부 삭제하고 `<img src="...">`로 통일**: `currentColor` 상속이 안 돼 컬러 variant(brand/danger 등)마다 아이콘 색을 고정값으로 박아야 한다. 지금 `TextButton`처럼 텍스트 색과 아이콘 색이 같이 바뀌는 컴포넌트가 이미 있어 채택하지 않았다.
- **Vitest에서만 `vi.mock`으로 아이콘 모듈을 우회**: 테스트는 통과하지만 실제 Next 빌드(`pnpm build`)는 여전히 깨진 상태로 남는다. 테스트가 그린데도 프로덕션이 깨지는 상태를 만들고 싶지 않아 기각.

## 영향

- 새 단색 아이콘을 추가할 때는 `docs/design.md`의 아이콘 파이프라인 규칙(`?react` import, svgr이 `currentColor`로 치환)이 이제 실제로 동작한다 — 더 이상 "문서만 있고 코드는 안 되는" 상태가 아니다.
- `next.config.ts`를 고치면 `pnpm build`만, `vitest.config.ts`를 고치면 `pnpm test`만 확인하면 된다(`.claude/rules/deploy.md` 기준 그대로 적용됨 — 두 설정은 서로 독립).
- 관련 파일: [next.config.ts](../../next.config.ts), [vitest.config.ts](../../vitest.config.ts), [svg.d.ts](../../svg.d.ts)
