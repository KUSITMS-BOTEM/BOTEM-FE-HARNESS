# sessionStorage/localStorage 헬퍼를 utils 밖으로 빼지 않고 예외로 허용한다

> 작성일: 2026-11-09

## 맥락

CodeRabbit이 `src/utils/wishPromptStorage.ts`에 "utils는 순수 함수만 허용되므로 sessionStorage를 읽고 쓰는 두 함수를 utils 밖으로 옮기라"는 리뷰를 남겼다. 실제로 `.claude/rules/code_style.md`의 `utils/` 규칙은 "도메인에 종속되지 않는 공통 순수 함수"로, 같은 패턴(`signupFlowStorage.ts`, `kakaoOauthState.ts`)이 이미 세 곳에 더 있었다. 전용 폴더(`src/storage/`) 신설도 검토했다.

## 결정

세 파일 모두 `src/utils/`에 그대로 둔다. 대신 `code_style.md`의 `utils/` 규칙에 "브라우저 storage(session/local Storage) 읽기·쓰기 헬퍼"를 명시적 예외로 추가한다.

## 근거

- 파일 이동 + 호출부 import 수정 + 새 폴더 구조 도입보다 규칙에 예외 한 줄 추가하는 비용이 훨씬 작다.
- 세 파일 모두 `{domain}Storage.ts` 네이밍으로 이미 식별 가능해서, 같은 폴더 안에서도 "이건 순수 함수가 아니다"를 파일명만으로 구분할 수 있다.

## 버린 대안

- `src/storage/` 신설 (apis/가 서버 side-effect 전담 폴더로 분리된 것과 같은 논리) — 구조적으로는 더 일관되지만, 이 세 파일 외에 당장 늘어날 근거가 없어 지금 폴더를 만드는 건 과함.
- `src/lib/`로 이동 — lib은 "순수 설정값·인스턴스" 전용이라 상태를 변경하는 storage 헬퍼와 성격이 다름.

## 후속 갱신 (2026-11-11)

[folder_structure_refactoring.md](folder_structure_refactoring.md) 결정 5에 따라 `utils/`의 정의가 "도메인에 종속되지 않는 공통 순수 함수"에서 "도메인 폴더(`utils/{domain}/`) + 직속(범용)"으로 바뀌었다. 이 문서의 전제였던 "도메인 종속 파일은 `utils/`에 둘 수 없다"는 더 이상 유효하지 않다. Storage 헬퍼 예외(순수 함수가 아니어도 `{domain}Storage.ts` 네이밍이면 허용)는 유지하되, 위치는 해당 도메인 폴더다(예: `utils/wish/wishPromptStorage.ts`, `utils/auth/signupFlowStorage.ts`). 아래 본문의 `src/utils/` 경로는 결정 당시(2026-11-09) 기준이다.

## 영향

- `utils/`에 새로운 storage 헬퍼를 추가할 때 `{domain}Storage.ts` 네이밍을 따르면 순수 함수 규칙의 예외로 허용된다.
- `.claude/rules/code_style.md`의 `utils/` 항목에 이 예외를 1줄로 반영.
