# React 렌더 측정 도구(react-devtools-cdt-mcp)를 instrumentation-client에서 개발 모드에만 등록한다

> 작성일: 2026-12-01

## 맥락

- `/perf`는 Lighthouse 위주라 리렌더·느린 상호작용을 잴 수단이 없었다. `performance.md`는 "Profiler로 확인한 뒤에만 `memo`"를 요구하지만, agent가 직접 Profiler를 볼 방법이 없어 측정 없이 판단하거나 미측정으로 남겼다.
- `react-devtools-cdt-mcp`(React 공식 레포 패키지)는 페이지 안에서 React 내부 정보(컴포넌트 트리·props·hook·commit별 렌더 시간)를 Chrome DevTools MCP에 도구로 노출한다. React보다 먼저 실행돼야 한다.
- 참고한 BUNCH_Client는 webpack 개발 서버의 클라이언트 진입점 맨 앞에 넣는다(`next dev --webpack`). Next 개발 도구 화면이 먼저 react-dom을 연결하면 `Missing internals for renderer 0` 오류가 나서였다. 우리 개발 서버는 Turbopack이고 SVG·Tailwind 설정이 `turbopack.rules`에만 있어 이 방식을 쓰려면 webpack 설정을 한 벌 더 만들어야 한다.

## 결정

`src/instrumentation-client.ts` 맨 위에서 `process.env.NODE_ENV === "development"`일 때만 `require("react-devtools-cdt-mcp/register")`한다. 패키지는 `devDependencies`(0.1.0 고정)에 둔다. MCP 서버(`chrome-devtools-mcp`)는 레포가 아니라 각자 사용자 범위로 등록한다(절차는 [perf/SKILL.md](../../.claude/skills/perf/SKILL.md) 「렌더 측정」).

## 근거

- Turbopack 개발 서버(Next 16.4.6, React 19.3)에서 새로 연 `/home`으로 확인했다(2026-12-01, Playwright로 도구 직접 호출): 앱 컴포넌트 검색(`Forget(HomeFundingTab)`), props·hook 조회, 탭 전환 렌더 기록(commit 8개, 컴포넌트별 `actualDuration`)이 모두 동작했고 `Missing internals` 오류는 없었다.
- 조건문 안 `require`라 운영 빌드에서는 분기째 제거된다(`pnpm build` 결과물에 패키지 코드가 없음을 확인).
- 감수한 점: 실험 단계 패키지라 도구 이름·출력이 버전마다 바뀔 수 있다. 개발 서버가 모든 commit을 기록해 조금 느려질 수 있다(미측정).

## 버린 대안

- **webpack 진입점 주입(BUNCH 방식)**: 확실히 가장 먼저 실행되지만 개발 서버를 webpack으로 바꾸고 SVG·Tailwind 설정을 두 벌 유지해야 한다.
- **React DevTools 브라우저 확장으로 사람이 직접 측정**: agent가 측정·전후 비교를 할 수 없다.

## 영향

- 개발 모드 첫 화면 JS에 약 120KB(비압축)가 더해진다. 운영에는 영향 없다.
- Next 업그레이드 뒤 `Missing internals` 오류가 나면 instrumentation-client가 react-dom보다 늦게 실행되는 것이다. 이때 등록 위치를 다시 정한다.
- 관련: [src/instrumentation-client.ts](../../src/instrumentation-client.ts), [perf/SKILL.md](../../.claude/skills/perf/SKILL.md), [svg_icon_pipeline_turbopack_vite.md](svg_icon_pipeline_turbopack_vite.md)
