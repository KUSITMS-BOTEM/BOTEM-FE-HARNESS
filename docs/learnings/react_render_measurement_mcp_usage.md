# React 렌더 측정(Chrome DevTools MCP) 사용법 — 설정 한 번, 이후엔 Claude에게 말로 부탁

> 작성일: 2026-12-01
> 브랜치: `refactor/255-home-performance`
> 결론: **각자 MCP를 한 번 등록하고 `pnpm dev`를 켠 뒤 Claude에게 "화면 + 조작 + 알고 싶은 것"을 부탁한다. 결과는 대화창에 요약되고, `/perf`로 하면 troubleShootings에 남는다.**

## 증상 / 문제

`.claude/rules/performance.md`는 "Profiler로 리렌더를 확인한 뒤에만 `memo`"를 요구한다. 하지만 Claude가 React Profiler를 직접 볼 수 없어서, 리렌더·느린 상호작용은 추측으로 판단하거나 미측정으로 남겼다.

## 원인 / 패턴

두 부분으로 나뉜다.

- **페이지 쪽(레포에 있음)**: `react-devtools-cdt-mcp`가 `src/instrumentation-client.ts`에서 개발 모드일 때만 등록된다. 컴포넌트 트리·props·hook·commit별 렌더 시간을 도구로 노출한다. 운영 빌드에는 들어가지 않는다.
- **MCP 서버(각자 등록)**: `chrome-devtools-mcp`가 자기 Chrome 창을 열고, 페이지가 노출한 `react` 도구 묶음을 찾아 Claude에게 넘긴다.

등록 위치를 webpack 진입점이 아니라 instrumentation-client로 정한 이유는 [react_devtools_mcp_instrumentation_client.md](../decisions/react_devtools_mcp_instrumentation_client.md).

## 결론 및 참고

### 1. 처음 한 번 설정 (각자 자기 PC에서)

1. `pnpm install`
2. MCP 등록(레포가 아니라 내 Claude 설정 `~/.claude.json`에 저장된다)
   ```bash
   claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@1.14.0 --categoryExperimentalThirdParty --no-usage-statistics --no-performance-crux
   ```
3. `claude mcp list`에서 `chrome-devtools ... ✔ Connected` 확인
4. **Claude 세션을 새로 시작한다.** 이미 열린 세션에는 도구가 보이지 않는다.

옵션을 바꾸려면 `claude mcp remove chrome-devtools -s user` 후 다시 등록한다.

### 2. 측정할 때마다

1. `pnpm dev`로 개발 서버를 켠다(운영 빌드에는 측정 코드가 없다).
2. Claude에게 화면·조작·알고 싶은 것을 한 문장으로 부탁한다.

| 하고 싶은 것              | 이렇게 부탁                                                                       |
| ------------------------- | --------------------------------------------------------------------------------- |
| 느린 조작의 원인 찾기     | "홈에서 위시 탭 → 펀딩 탭 전환할 때 렌더 기록해서 가장 오래 걸린 컴포넌트 알려줘" |
| 불필요한 리렌더 찾기      | "펀딩 상세에서 금액 입력할 때 어떤 컴포넌트가 몇 번 렌더되는지 봐줘"              |
| 화면 요소가 어느 코드인지 | "홈의 '위시 추가' 버튼이 어느 컴포넌트·파일인지 찾아줘"                           |
| 상태 확인                 | "`HomeFundingTab`의 props랑 hook 값 보여줘"                                       |
| 고친 뒤 효과 확인         | "고치기 전후로 같은 조작 하고 commit 수랑 렌더 시간 비교해줘"                     |

3. Claude가 MCP 전용 Chrome 창을 열어 화면 이동 → 녹화 → 조작을 한다. 과정은 그 창에서 보인다.
4. 결과는 대화창에 요약된다(예: "commit 8개, 가장 오래 걸린 건 `FundingCardCarousel` 5.1ms").

`/perf`로 성능 작업을 하면 상호작용 증상일 때 진단 단계에서 이 측정을 자동으로 하고 전후 수치를 기록한다(perf/SKILL.md 「렌더 측정」).

### 3. 결과를 보는 곳

| 어디                     | 무엇                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| Claude 대화창            | 측정 결과 요약. 기본은 여기서 본다                                                      |
| MCP가 연 Chrome 창       | 측정 과정. 그래프가 필요하면 이 창에서 DevTools **Performance 탭**을 직접 열어 녹화한다 |
| `docs/troubleShootings/` | `/perf`로 진행했을 때 남는 전후 기록                                                    |

React DevTools 확장의 Profiler 탭은 MCP 전용 프로필에 확장이 없어서 바로 쓸 수 없다. 설치하면 같은 hook을 두고 등록 코드와 충돌할 수 있다(미확인).

### 4. 주의점

- **수치는 전후 비교에만 쓴다.** 개발 빌드라 운영보다 느리다.
- **MCP의 Chrome은 전용 프로필이라 평소 Chrome과 로그인을 공유하지 않는다.** MSW 개발 서버면 `isLoggedIn=true` 쿠키로 로그인 뒤 화면을 연다. 실서버면 그 창에서 처음 한 번 로그인한다.
- 컴포넌트 이름은 React Compiler 때문에 `Forget(HomeFundingTab)`처럼 보인다. 찾을 때는 원래 이름으로 찾는다. `Forget(b)` 같은 축약 이름은 Next 개발 도구 화면의 컴포넌트라 무시한다.
- 컴포넌트 uid(`r5` 등)는 새로고침하면 바뀐다.
- 측정 도구가 없는 세션이면 렌더는 「미측정」으로 보고한다. 추측으로 `memo`를 넣지 않는다.

### 5. 안 될 때

| 증상                                      | 확인할 것                                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Claude가 chrome-devtools 도구가 없다고 함 | 등록 후 세션을 새로 시작했는지, `claude mcp list` 상태                                          |
| `react` 도구 묶음이 안 보임               | 개발 서버(`pnpm dev`)인지, 페이지를 새로고침했는지                                              |
| `Missing internals for renderer` 오류     | Next 업그레이드 뒤 등록 코드가 React보다 늦게 실행되는 경우. 등록 위치를 다시 정한다(결정 기록) |
| 도구 이름이 문서와 다름                   | 실험 단계 도구라 버전마다 바뀐다. `list_3p_developer_tools`로 다시 조회한다                     |
