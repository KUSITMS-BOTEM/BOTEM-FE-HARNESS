// 세션 로그(.dev/session-logs) 경로 규칙의 단일 소스
//
// 쓰기(log-prompt·log-tool)와 읽기(session-state·session-export)가 모두 이 파일만 쓴다.
// 규칙이 갈라지면 게이트가 빈 로그를 읽고 조용히 통과하므로 다른 곳에서 경로를 조립하지 말 것.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// 하위 디렉터리에서 claude를 실행해도 프로젝트 루트 기준이 되도록 CLAUDE_PROJECT_DIR 우선
export function projectDir() {
  return process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
}

export function logRoot(dir = projectDir()) {
  return join(dir, '.dev', 'session-logs');
}

// 원본 브랜치명 (detached HEAD면 '')
export function currentBranch(dir = projectDir()) {
  try {
    return execSync('git branch --show-current', {
      cwd: dir,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return '';
  }
}

// 폴더명·Dataview 매칭 키로 쓰는 치환본
export function branchKey(branch) {
  return (branch ?? '').replace(/[/\\:]/g, '-') || '_detached';
}

export function sid8(sessionId) {
  return (sessionId ?? '').slice(0, 8);
}

export function dateStr(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// 지금 이 세션이 쓰는(=게이트가 읽는) jsonl 경로
export function sessionLogPath(sessionId, { dir = projectDir(), branch, now = new Date() } = {}) {
  const b = branch ?? currentBranch(dir);
  return {
    branch: b,
    path: join(logRoot(dir), branchKey(b), `${dateStr(now)}_${sid8(sessionId)}.jsonl`),
  };
}

// 항목에 원본 branch 필드를 붙여 append. ifExists면 파일이 있을 때만 쓴다 (markGate용)
export function appendLogEntry(sessionId, entry, { ifExists = false } = {}) {
  const { branch, path } = sessionLogPath(sessionId);
  if (ifExists && !existsSync(path)) return null;
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify({ ...entry, branch }) + '\n', 'utf8');
  return path;
}
