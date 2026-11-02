// 세션 로그(.dev/session-logs) 조회 헬퍼 — stop-review-gate.mjs · pre-pr-gate.mjs 공용
//
// 로그 파일 경로 규칙은 lib/log-path.mjs 한 곳에만 있다 (쓰기 훅과 공유).
// 여기서 경로를 따로 조립하면 게이트가 빈 로그를 읽고 조용히 통과한다.
import { existsSync, readFileSync } from "node:fs";
import { appendLogEntry, sessionLogPath } from "./lib/log-path.mjs";

// 이번 세션에서 수정한 파일 · 실행한 스킬 · 이미 발동한 게이트
export function readSession(sessionId) {
  const state = { files: [], skills: [], gates: [] };
  const { path } = sessionLogPath(sessionId);
  if (!existsSync(path)) return state;

  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const e = JSON.parse(line);
      if (e.type === "file" && e.path) state.files.push(e.path);
      else if (e.type === "skill" && e.skill) state.skills.push(e.skill);
      else if (e.type === "gate" && e.kind) state.gates.push(e.kind);
    } catch {}
  }
  return state;
}

// 무한루프 백스톱 — 발동 사실을 기록해 같은 세션에서 두 번 발동하지 않게 한다
export function markGate(sessionId, kind) {
  appendLogEntry(
    sessionId,
    { ts: new Date().toISOString(), type: "gate", kind },
    { ifExists: true },
  );
}
