// 세션 로그(.dev/session-logs) 조회 헬퍼 — stop-review-gate.mjs · pre-pr-gate.mjs 공용
//
// 로그 파일 경로 규칙은 log-tool.mjs와 반드시 같아야 한다 (브랜치 / 날짜_sid8.jsonl).
// 한쪽만 바꾸면 게이트가 빈 로그를 읽고 조용히 통과한다.
import { execSync } from 'node:child_process';
import { existsSync, appendFileSync, readFileSync } from 'node:fs';

function logPath(sessionId) {
  let branch = '';
  try {
    branch = execSync('git branch --show-current', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {}
  branch = branch.replace(/[/\\:]/g, '-');

  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  return `.dev/session-logs/${branch}/${dateStr}_${(sessionId ?? '').slice(0, 8)}.jsonl`;
}

// 이번 세션에서 수정한 파일 · 실행한 스킬 · 이미 발동한 게이트
export function readSession(sessionId) {
  const state = { files: [], skills: [], gates: [] };
  const path = logPath(sessionId);
  if (!existsSync(path)) return state;

  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const e = JSON.parse(line);
      if (e.type === 'file' && e.path) state.files.push(e.path);
      else if (e.type === 'skill' && e.skill) state.skills.push(e.skill);
      else if (e.type === 'gate' && e.kind) state.gates.push(e.kind);
    } catch {}
  }
  return state;
}

// 무한루프 백스톱 — 발동 사실을 기록해 같은 세션에서 두 번 발동하지 않게 한다
export function markGate(sessionId, kind) {
  const path = logPath(sessionId);
  if (!existsSync(path)) return;
  appendFileSync(
    path,
    JSON.stringify({ ts: new Date().toISOString(), type: 'gate', kind }) + '\n',
    'utf8'
  );
}
