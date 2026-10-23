---
description: .harness 서브모듈에 커밋 안 된 변경이 있으면 하네스 레포에 먼저 커밋+push한다. /commit이 매번 가장 먼저 호출하지만 단독 호출(/harness-sync)도 가능. 이 레포지토리뿐 아니라 하네스를 서브모듈로 쓰는 모든 레포가 공유하는 스킬이므로 BOTEM-FE 전용 로직을 넣지 말 것.
---

`.harness` 서브모듈(이 스킬 파일 자체가 들어있는 곳)에 반영 안 된 변경이 있으면 하네스 레포에 커밋+push하고, 없으면 조용히 통과한다. 토큰을 아끼는 게 우선이므로 아래 절차만 정확히 따른다.

## 절차

1. **변경사항 확인**
   - 저장소 루트에서 `git -C .harness status --short` 실행.
   - 출력이 비어 있으면 아무 출력 없이 즉시 종료(호출한 쪽의 나머지 단계로 계속 진행).

2. **스테이징**
   - `git -C .harness add .`

3. **메시지 초안 작성**
   - `git -C .harness diff --staged`로 실제 변경 내용 확인.
   - `.claude/skills/commit/template.md`를 Read로 읽어 양식 확인 — 하네스 변경은 표에 따라 `[DOCS]` 태그 사용.
   - 위 양식대로 한국어 메시지 작성. 본문 불릿은 2~5개 권장, "왜" 위주.

4. **사용자 확인 (텍스트 + 객관식)**
   - 생성한 커밋 메시지 전문을 코드블록으로 먼저 채팅에 출력한다 (한글 인코딩 깨짐 방지 — `AskUserQuestion`의 `question` 필드에는 메시지 전문을 넣지 않는다).
   - 이어서 `AskUserQuestion` 도구로 묻기:
     - question: `위 메시지로 .harness에 커밋+push할까?`
     - header: `HarnessSync`
     - options:
       - `Yes` — 이 메시지로 `.harness`에 커밋 후 push
       - `No` — 하네스 동기화 취소
     - multiSelect: false

5. **분기 처리** ← 응답을 받은 즉시 이 단계를 실행한다. 멈추지 말 것.
   - **Yes**: `git -C .harness commit -m "$(cat <<'EOF' ... EOF)"` 형식의 HEREDOC으로 커밋 실행 후 `git -C .harness push`. 성공 후 `git -C .harness log -1 --oneline` 한 줄만 출력.
   - **No**: "하네스 동기화를 취소합니다." 한 문장만 출력하고 이 스킬과 이어서 호출됐던 나머지 작업(예: `/commit`의 남은 단계)을 모두 중단.

## 금지

- `.harness` 안에서 `git add -A` / `git add .` 자체는 허용(서브모듈 내부는 별도 레포이므로 BOTEM-FE 민감 파일 우회 위험과 무관). 단, BOTEM-FE 루트에서는 여전히 금지.
- `--no-verify`, `--amend`, `--no-gpg-sign` 등 hook/서명 우회 플래그 금지.
- `Co-Authored-By` 푸터 추가 금지.
- yes/no 외 다른 선택지 추가 금지, "No" 분기에서 이유를 묻지 말 것.
- BOTEM-FE 포인터 커밋(`git add .harness` 등)은 이 스킬의 범위가 아님 — 호출한 쪽(`/commit`)이 자연스럽게 처리.
