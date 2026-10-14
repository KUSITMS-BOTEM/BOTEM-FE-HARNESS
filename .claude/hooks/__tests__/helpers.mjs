import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOKS = fileURLToPath(new URL('..', import.meta.url));

export const TEST_CONFIG = { repo: 'KUSITMS-BOTEM/BOTEM-PLAN', pathPrefix: 'FE/session-log' };

// 지정 브랜치로 체크아웃된 임시 git 프로젝트 (커밋 없이도 branch --show-current가 동작)
// config: 프로젝트 루트 .session-export.json 내용 (null이면 파일 없음 = 업로드 미설정)
export function makeProject(branch = 'feat/12-login', { config = TEST_CONFIG } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'botem-hooks-'));
  execFileSync('git', ['init', '-q', '-b', branch], { cwd: dir });
  if (config !== null) writeFileSync(join(dir, '.session-export.json'), JSON.stringify(config), 'utf8');
  return dir;
}

export function checkout(dir, branch) {
  execFileSync('git', ['checkout', '-q', '-b', branch], { cwd: dir });
}

export function runHook(script, payload, { dir, env = {}, cwd } = {}) {
  return spawnSync(process.execPath, [join(HOOKS, script)], {
    cwd: cwd ?? dir,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, ...env },
  });
}

export function writeJsonl(file, entries) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, entries.map((e) => JSON.stringify(e)).join('\n') + '\n', 'utf8');
}

// 가짜 gh: 원격 파일 저장소를 메모리에 두고 Contents API GET/PUT을 흉내 낸다.
// putFailures = [409, 422]처럼 주면 PUT이 그 순서대로 먼저 실패한다.
export function fakeGh({ authed = true, putFailures = [], initial = {} } = {}) {
  const files = { ...initial }; // path → { content(base64), sha }
  const calls = [];
  let shaSeq = 0;
  const fail = (status) => ({ code: 1, stdout: '', stderr: `gh: error (HTTP ${status})` });
  const gh = (args, input) => {
    calls.push({ args, input });
    if (args[0] === 'auth') return authed ? { code: 0, stdout: '', stderr: '' } : { code: 1, stdout: '', stderr: 'not logged in' };
    const isPut = args.includes('PUT');
    const url = args.find((a) => a.startsWith('repos/'));
    const path = decodeURIComponent(url.split('/contents/')[1]);
    if (!isPut) {
      const f = files[path];
      return f ? { code: 0, stdout: JSON.stringify(f), stderr: '' } : fail(404);
    }
    if (putFailures.length > 0) return fail(putFailures.shift());
    const body = JSON.parse(input);
    if (files[path] && body.sha !== files[path].sha) return fail(409);
    files[path] = { content: body.content, sha: `sha${++shaSeq}` };
    return { code: 0, stdout: '{}', stderr: '' };
  };
  return { gh, files, calls, read: (p) => Buffer.from(files[p].content, 'base64').toString('utf8') };
}
