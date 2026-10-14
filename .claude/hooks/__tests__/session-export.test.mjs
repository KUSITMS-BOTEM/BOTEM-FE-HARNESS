import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { HOOKS, TEST_CONFIG, checkout, fakeGh, makeProject, runHook, writeJsonl } from './helpers.mjs';
import { branchKey, logRoot, sessionLogPath } from '../lib/log-path.mjs';
import { mask } from '../lib/mask.mjs';
import {
  ENDED_DIR,
  MANIFEST,
  defang,
  exportSession,
  fenceFor,
  loadConfig,
  putFile,
  readManifest,
  readSessionEntries,
  renderSession,
  retryCandidates,
  writeManifestEntry,
} from '../lib/session-export.mjs';
import { markGate, readSession } from '../session-state.mjs';

const SID = 'abcd1234-0000-0000-0000-000000000000';
const SID8 = 'abcd1234';
const noSleep = async () => {};
const R = 'KUSITMS-BOTEM/BOTEM-PLAN';

describe('log-path: 쓰기 훅과 session-state가 같은 경로를 쓴다', () => {
  let dir;
  beforeEach(() => {
    dir = makeProject('feat/12-login');
    process.env.CLAUDE_PROJECT_DIR = dir;
  });

  test('log-prompt·log-tool이 쓴 파일 = sessionLogPath = readSession이 읽는 파일', () => {
    runHook('log-prompt.mjs', { session_id: SID, prompt: '로그인 만들어줘' }, { dir });
    runHook(
      'log-tool.mjs',
      { session_id: SID, tool_name: 'Edit', tool_input: { file_path: '/p/src/a.ts' } },
      { dir }
    );
    runHook(
      'log-tool.mjs',
      { session_id: SID, tool_name: 'Skill', tool_input: { skill: 'quality-review' } },
      { dir }
    );

    const { path } = sessionLogPath(SID);
    assert.ok(path.startsWith(join(dir, '.dev', 'session-logs', 'feat-12-login')));
    const lines = readFileSync(path, 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(lines.length, 3);
    assert.ok(lines.every((l) => l.branch === 'feat/12-login'), '모든 항목에 원본 branch');
    assert.deepEqual(readSession(SID), {
      files: ['/p/src/a.ts'],
      skills: ['quality-review'],
      gates: [],
    });
  });

  test('하위 디렉터리에서 실행해도 프로젝트 루트 기준 (AC11)', () => {
    mkdirSync(join(dir, 'src'));
    runHook('log-prompt.mjs', { session_id: SID, prompt: 'x' }, { dir, cwd: join(dir, 'src') });
    assert.ok(existsSync(sessionLogPath(SID).path));
    assert.equal(existsSync(join(dir, 'src', '.dev')), false);
  });

  test('브랜치 치환 규칙과 detached', () => {
    assert.equal(branchKey('feat/1-a\\b:c'), 'feat-1-a-b-c');
    assert.equal(branchKey(''), '_detached');
    assert.match(sessionLogPath(SID, { branch: '' }).path, /[\\/]_detached[\\/]\d{4}-\d{2}-\d{2}_abcd1234\.jsonl$/);
  });
});

describe('readSession 회귀 (AC9)', () => {
  test('export 이후에도 files/skills/gates 동일, jsonl 원위치·무변경', async () => {
    const dir = makeProject('feat/12-login');
    process.env.CLAUDE_PROJECT_DIR = dir;
    runHook('log-prompt.mjs', { session_id: SID, prompt: '버튼 수정' }, { dir });
    runHook(
      'log-tool.mjs',
      { session_id: SID, tool_name: 'Write', tool_input: { file_path: '/p/src/components/B.tsx' } },
      { dir }
    );
    markGate(SID, 'test');
    const before = readSession(SID);
    const { path } = sessionLogPath(SID);
    const bytes = readFileSync(path, 'utf8');

    const { gh, read } = fakeGh();
    const r = await exportSession(SID8, { dir, gh, sleep: noSleep });
    assert.equal(r.status, 'uploaded');

    assert.deepEqual(readSession(SID), before);
    assert.deepEqual(before.gates, ['test']);
    assert.equal(readFileSync(path, 'utf8'), bytes);
    assert.doesNotMatch(read(r.mdPath), /gate/, '게이트 마커는 렌더 제외');
  });
});

describe('조각 병합 + 렌더 스냅샷 (AC2, AC5)', () => {
  test('브랜치 전환·자정 경과 조각 + 구 jsonl(branch 필드 없음)이 md 1개로 병합', () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    writeJsonl(join(root, 'feat-12-login', `2026-10-13_${SID8}.jsonl`), [
      { ts: '2026-10-13T14:50:00.000Z', type: 'cmd', tool: 'Bash', cmd: 'git status', branch: 'feat/12-login' },
      { ts: '2026-10-13T14:51:00.000Z', type: 'prompt', content: '로그인 폼 만들어줘', branch: 'feat/12-login' },
      { ts: '2026-10-13T14:52:00.000Z', type: 'file', action: 'write', path: 'src/Login.tsx', branch: 'feat/12-login' },
      { ts: '2026-10-13T14:52:30.000Z', type: 'gate', kind: 'test', branch: 'feat/12-login' },
    ]);
    // 구 형식: branch 필드 없음 → 디렉터리명으로 복원
    writeJsonl(join(root, 'fix-3-bug', `2026-10-14_${SID8}.jsonl`), [
      { ts: '2026-10-13T15:10:00.000Z', type: 'prompt', content: '첫 줄\n둘째 줄' },
      { ts: '2026-10-13T15:11:00.000Z', type: 'skill', skill: 'test' },
      { ts: '2026-10-13T15:12:00.000Z', type: 'cmd', tool: 'Bash', cmd: 'echo a\necho b' },
    ]);
    writeJsonl(join(root, 'fix-3-bug', `2026-10-14_ffff0000.jsonl`), [
      { ts: '2026-10-13T15:00:00.000Z', type: 'prompt', content: '다른 세션' },
    ]);

    const { entries, fragments } = readSessionEntries(root, SID8);
    assert.equal(fragments.length, 2);
    const { md, mdPath } = renderSession(SID8, entries);
    assert.equal(mdPath, `FE/session-log/feat-12-login/2026-10-13_${SID8}.md`);
    assert.equal(
      md,
      [
        '---',
        'type: session-log',
        'date: 2026-10-13',
        'branch: "feat/12-login"',
        'branch_key: "feat-12-login"',
        'branch_keys: ["feat-12-login", "fix-3-bug"]',
        'session: "abcd1234"',
        'tags: [fe, session-log]',
        '---',
        '',
        '# feat/12-login · 2026-10-13 23:50',
        '',
        '## Session Flow',
        '',
        '### 1. (프롬프트 이전 액션)',
        '',
        '- ⚡ cmd: git status',
        '',
        '### 2. 로그인 폼 만들어줘',
        '',
        '- 📝 write: src/Login.tsx',
        '',
        '### 3. 첫 줄',
        '',
        '> 첫 줄',
        '> 둘째 줄',
        '',
        '- 🧩 skill: test',
        '- ⚡ cmd:',
        '',
        '  ```',
        '  echo a',
        '  echo b',
        '  ```',
        '',
      ].join('\n')
    );
  });

  test('루트 직속(구 detached) 조각도 수집, branch_key=_detached', () => {
    const dir = makeProject('main');
    writeJsonl(join(logRoot(dir), `2026-10-13_${SID8}.jsonl`), [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'hi' },
    ]);
    const { entries } = readSessionEntries(logRoot(dir), SID8);
    const { md, mdPath } = renderSession(SID8, entries);
    assert.equal(mdPath, `FE/session-log/_detached/2026-10-13_${SID8}.md`);
    assert.match(md, /branch_keys: \["_detached"\]/);
    assert.match(md, /### 1\. hi\n\n- \(액션 없음\)/);
  });
});

describe('마스킹 7종 (AC7)', () => {
  const secrets = {
    ghp: 'ghp_' + 'A'.repeat(36),
    pat: 'github_pat_' + 'B1_'.repeat(10),
    gsk: 'gsk_' + 'c'.repeat(40),
    sk: 'sk-proj-' + 'D'.repeat(30),
    bearer: 'eyJhbGciOiJIUzI1NiJ9.payload.sig',
    apiKey: 'supersecretvalue123',
    urlPass: 'p4ssw0rd',
  };
  const text = [
    `token ${secrets.ghp}`,
    `pat ${secrets.pat}`,
    `groq ${secrets.gsk}`,
    `openai ${secrets.sk}`,
    `curl -H "Authorization: Bearer ${secrets.bearer}"`,
    `export api_key=${secrets.apiKey}`,
    `git clone https://user:${secrets.urlPass}@github.com/x/y`,
  ].join('\n');

  test('mask()가 7종 원문을 모두 제거', () => {
    const out = mask(text);
    for (const [k, v] of Object.entries(secrets)) assert.ok(!out.includes(v), `${k} 노출: ${out}`);
    assert.match(out, /api_key=\*\*\*/);
    assert.match(out, /https:\/\/\*\*\*@github\.com/);
  });

  test('대소문자·접두어 변형 (GITHUB_TOKEN:, Password =, apikey=)', () => {
    const out = mask('GITHUB_TOKEN: abc123\nPassword = hunter2\napikey=zzz');
    for (const v of ['abc123', 'hunter2', 'zzz']) assert.ok(!out.includes(v), out);
  });

  test('렌더된 md(프롬프트·cmd·path)에 원문 0건', () => {
    const entries = [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: text, branch: 'main' },
      { ts: '2026-10-13T01:00:01.000Z', type: 'cmd', cmd: text, branch: 'main' },
      { ts: '2026-10-13T01:00:02.000Z', type: 'file', action: 'edit', path: `/x/${secrets.ghp}`, branch: 'main' },
    ];
    const { md } = renderSession(SID8, entries);
    for (const v of Object.values(secrets)) assert.ok(!md.includes(v));
  });
});

describe('매니페스트 (.export-state.json)', () => {
  test('size는 렌더 시 스냅샷 — 업로드 중 append된 줄은 업로드됨으로 오판하지 않음', async () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    const file = join(root, 'main', `2026-10-13_${SID8}.jsonl`);
    writeJsonl(file, [{ ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'a' }]);
    const sizeAtRender = statSync(file).size;

    const fake = fakeGh();
    const gh = (args, input) => {
      if (args.includes('PUT')) appendFileSync(file, JSON.stringify({ ts: 'z', type: 'prompt', content: 'late' }) + '\n');
      return fake.gh(args, input);
    };
    await exportSession(SID8, { dir, gh, sleep: noSleep });

    const rec = readManifest(root)[SID8];
    assert.equal(rec.fragments[`main/2026-10-13_${SID8}.jsonl`], sizeAtRender);
    assert.ok(statSync(file).size > sizeAtRender);
    mkdirSync(join(root, ENDED_DIR), { recursive: true });
    writeFileSync(join(root, ENDED_DIR, SID8), '');
    assert.deepEqual(retryCandidates(root), [SID8], '늦게 붙은 줄 때문에 재시도 대상');
  });

  test('재읽기 병합 + tmp→rename (다른 sid 보존, tmp 잔존 없음)', () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    mkdirSync(root, { recursive: true });
    writeManifestEntry(root, 'aaaa0000', { mdPath: 'x', fragments: {} });
    writeManifestEntry(root, 'bbbb0000', { mdPath: 'y', fragments: {} });
    assert.deepEqual(Object.keys(readManifest(root)).sort(), ['aaaa0000', 'bbbb0000']);
    assert.deepEqual(readdirSync(root).filter((n) => n.endsWith('.tmp')), []);
    assert.ok(existsSync(join(root, MANIFEST)));
  });

  test('최초 export 경로 고정 — 조각이 바뀌어도 같은 md 갱신', async () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    writeJsonl(join(root, 'dev', `2026-10-20_${SID8}.jsonl`), [
      { ts: '2026-10-20T01:00:00.000Z', type: 'prompt', content: 'resume 후', branch: 'dev' },
    ]);
    mkdirSync(root, { recursive: true });
    writeManifestEntry(root, SID8, { mdPath: 'FE/session-log/main/2026-10-01_abcd1234.md', fragments: {} });
    const r = await exportSession(SID8, { dir, gh: fakeGh().gh, sleep: noSleep });
    assert.equal(r.mdPath, 'FE/session-log/main/2026-10-01_abcd1234.md');
  });
});

describe('재시도 대상 (AC4, AC6)', () => {
  test('ended 마커 / 30분 비활성만 대상, 살아 있는 세션·업로드 완료·현재 세션 제외', () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    const now = Date.now();
    const mk = (sid, ageMin) => {
      const f = join(root, 'main', `2026-10-13_${sid}.jsonl`);
      writeJsonl(f, [{ ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: sid }]);
      const t = (now - ageMin * 60 * 1000) / 1000;
      utimesSync(f, t, t);
      return f;
    };
    mk('ended001', 1);
    mk('idle0001', 31);
    mk('live0001', 1);
    const up = mk('uploaded', 60);
    mk('current1', 60);
    mkdirSync(join(root, ENDED_DIR), { recursive: true });
    writeFileSync(join(root, ENDED_DIR, 'ended001'), '');
    writeManifestEntry(root, 'uploaded', {
      mdPath: 'x',
      fragments: { 'main/2026-10-13_uploaded.jsonl': statSync(up).size },
    });

    assert.deepEqual(retryCandidates(root, { now, exclude: 'current1' }).sort(), ['ended001', 'idle0001']);
  });
});

describe('Contents API 업로드 (404/409/422 재시도)', () => {
  test('404 → sha 없이 신규 PUT, 기존 파일이면 sha 포함, 동일 내용이면 PUT 생략', async () => {
    const fake = fakeGh();
    assert.deepEqual(await putFile(R, 'FE/a.md', '# 한글', 'm', { gh: fake.gh, sleep: noSleep }), { ok: true });
    assert.equal(JSON.parse(fake.calls[1].input).sha, undefined);
    assert.equal(fake.read('FE/a.md'), '# 한글');

    await putFile(R, 'FE/a.md', '# 수정', 'm', { gh: fake.gh, sleep: noSleep });
    assert.equal(JSON.parse(fake.calls[3].input).sha, 'sha1');

    const n = fake.calls.length;
    const r = await putFile(R, 'FE/a.md', '# 수정', 'm', { gh: fake.gh, sleep: noSleep });
    assert.deepEqual(r, { ok: true, unchanged: true });
    assert.equal(fake.calls.length, n + 1, 'GET만 호출');
  });

  test('409/422 → sha 재조회 + 1s,2s 백오프 후 성공', async () => {
    const fake = fakeGh({ putFailures: [409, 422] });
    const sleeps = [];
    const r = await putFile(R, 'FE/b.md', 'x', 'm', { gh: fake.gh, sleep: async (ms) => sleeps.push(ms) });
    assert.equal(r.ok, true);
    assert.deepEqual(sleeps, [1000, 2000]);
    assert.equal(fake.calls.filter((c) => !c.args.includes('PUT')).length, 3, '매 시도 GET 재조회');
  });

  test('409 연속 → 4회 백오프(1,2,4,8s) 후 실패, 매니페스트 미기록', async () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    writeJsonl(join(root, 'main', `2026-10-13_${SID8}.jsonl`), [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'a' },
    ]);
    const fake = fakeGh({ putFailures: [409, 409, 409, 409, 409] });
    const sleeps = [];
    const r = await exportSession(SID8, { dir, gh: fake.gh, sleep: async (ms) => sleeps.push(ms) });
    assert.equal(r.status, 'failed');
    assert.deepEqual(sleeps, [1000, 2000, 4000, 8000]);
    assert.equal(existsSync(join(root, MANIFEST)), false);
  });

  test('500 등 그 외 오류는 재시도 없이 실패', async () => {
    const fake = fakeGh({ putFailures: [500] });
    const r = await putFile(R, 'FE/c.md', 'x', 'm', { gh: fake.gh, sleep: noSleep });
    assert.deepEqual(r, { ok: false, reason: 'PUT 500' });
  });
});

describe('gh 미인증·킬스위치·SessionEnd (AC8)', () => {
  const seed = (dir) =>
    writeJsonl(join(logRoot(dir), 'main', `2026-10-13_${SID8}.jsonl`), [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'a' },
    ]);

  test('gh 미인증 → no-gh, 업로드·매니페스트 없음', async () => {
    const dir = makeProject('main');
    seed(dir);
    const fake = fakeGh({ authed: false });
    const r = await exportSession(SID8, { dir, gh: fake.gh, sleep: noSleep });
    assert.equal(r.status, 'no-gh');
    assert.equal(fake.calls.length, 1);
    assert.equal(existsSync(join(logRoot(dir), MANIFEST)), false);
  });

  test('BOTEM_SESSION_EXPORT=0 → 아무것도 안 함', async () => {
    const dir = makeProject('main');
    seed(dir);
    const fake = fakeGh();
    process.env.BOTEM_SESSION_EXPORT = '0';
    try {
      assert.equal((await exportSession(SID8, { dir, gh: fake.gh })).status, 'disabled');
    } finally {
      delete process.env.BOTEM_SESSION_EXPORT;
    }
    assert.equal(fake.calls.length, 0);
    const end = runHook('session-end.mjs', { session_id: SID }, { dir, env: { BOTEM_SESSION_EXPORT: '0' } });
    assert.equal(end.status, 0);
    assert.equal(existsSync(join(logRoot(dir), ENDED_DIR)), false);
  });

  test('gh 미설치(PATH 비움): export CLI exit 0, session-end는 마커 생성 후 exit 0', () => {
    const dir = makeProject('main');
    seed(dir);
    const env = { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: '' };
    const cli = spawnSync(process.execPath, [join(HOOKS, 'lib', 'session-export.mjs'), SID8], {
      env,
      encoding: 'utf8',
    });
    assert.equal(cli.status, 0);
    assert.equal(cli.stdout, '');
    assert.equal(existsSync(join(logRoot(dir), MANIFEST)), false);

    const end = runHook('session-end.mjs', { session_id: SID }, { dir, env: { PATH: '' } });
    assert.equal(end.status, 0);
    assert.equal(end.stdout, '');
    assert.ok(existsSync(join(logRoot(dir), ENDED_DIR, SID8)));
  });
});

describe('cleanup-session-logs (SessionStart)', () => {
  test('14일+업로드만 삭제, 30일 초과는 강제 삭제+stderr 경고, stdout 0바이트, resume 시 마커 삭제', () => {
    const dir = makeProject('main');
    const root = logRoot(dir);
    const day = 24 * 60 * 60;
    const now = Date.now() / 1000;
    const mk = (name, ageDays) => {
      const f = join(root, 'main', name);
      writeJsonl(f, [{ ts: '2026-09-01T00:00:00.000Z', type: 'prompt', content: name }]);
      utimesSync(f, now - ageDays * day, now - ageDays * day);
      return f;
    };
    const upOld = mk('2026-09-20_upld0001.jsonl', 15);
    const notUp = mk('2026-09-20_noup0001.jsonl', 15);
    const ancient = mk('2026-09-01_anci0001.jsonl', 31);
    const fresh = mk('2026-10-13_fres0001.jsonl', 1);
    writeManifestEntry(root, 'upld0001', {
      mdPath: 'x',
      fragments: { 'main/2026-09-20_upld0001.jsonl': statSync(upOld).size },
    });
    mkdirSync(join(root, ENDED_DIR), { recursive: true });
    writeFileSync(join(root, ENDED_DIR, 'resu0001'), '');

    const r = runHook(
      'cleanup-session-logs.mjs',
      { session_id: 'resu0001-xxxx', source: 'resume' },
      { dir, env: { BOTEM_SESSION_EXPORT: '0' } }
    );
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
    assert.equal(existsSync(upOld), false);
    assert.equal(existsSync(notUp), true, '미업로드 14일은 보존');
    assert.equal(existsSync(ancient), false);
    assert.equal(existsSync(fresh), true);
    assert.match(r.stderr, /경고: 30일간 업로드되지 않은 로그 1개 삭제 — main\/2026-09-01_anci0001\.jsonl/);
    assert.equal(existsSync(join(root, ENDED_DIR, 'resu0001')), false);
  });
});

describe('브랜치 전환 실제 훅 경로 (AC5)', () => {
  test('세션 중 checkout → 조각 2개, branch_keys 2개', async () => {
    const dir = makeProject('feat/1-a');
    runHook('log-prompt.mjs', { session_id: SID, prompt: '1' }, { dir });
    checkout(dir, 'fix/2-b');
    runHook('log-prompt.mjs', { session_id: SID, prompt: '2' }, { dir });
    const { fragments, entries } = readSessionEntries(logRoot(dir), SID8);
    assert.equal(fragments.length, 2);
    assert.match(renderSession(SID8, entries).md, /branch_keys: \["feat-1-a", "fix-2-b"\]/);
  });
});

describe('마스킹 확장 (M1)', () => {
  const positives = {
    gho: 'gho_' + 'a'.repeat(36),
    ghs: 'ghs_' + 'b'.repeat(36),
    ghu: 'ghu_' + 'c'.repeat(36),
    ghr: 'ghr_' + 'd'.repeat(36),
    akia: 'AKIA' + 'ABCDEFGHIJKLMNOP',
    asia: 'ASIA' + 'QRSTUVWXYZ234567',
    jwt: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl',
    slack: 'xoxb-1234567890-abcdefghij',
    google: 'AIza' + 'S'.repeat(35),
    skAnt: 'sk-ant-api03-' + 'x'.repeat(30),
    skProj: 'sk-proj-' + 'y'.repeat(30),
    ghp: 'ghp_' + 'z'.repeat(36),
    pat: 'github_pat_' + 'Q'.repeat(30),
    gsk: 'gsk_' + 'g'.repeat(30),
  };
  for (const [name, secret] of Object.entries(positives)) {
    test(`토큰 형태: ${name}`, () => {
      const out = mask(`value ${secret} end`);
      assert.ok(!out.includes(secret), out);
    });
  }

  const contextual = [
    ['PEM 블록', '-----BEGIN RSA PRIVATE KEY-----\nMIIEsecretbody\n-----END RSA PRIVATE KEY-----', ['MIIEsecretbody']],
    ['PEM END 잘림', '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXk', ['b3BlbnNzaC1rZXk']],
    ['JSON 따옴표 키', '{"password": "hunter2", "a": 1}', ['hunter2']],
    ['따옴표 값 공백 포함', 'API_KEY="a b c" SECRET=\'d e f\'', ['a b c', 'd e f', ' b ', ' e ']],
    ['PASSWD/PASS/PWD/CREDENTIALS', 'DB_PASSWD=p1 PASS=p2 MY_PWD=p3 credentials: p4 CREDENTIAL=p5', ['p1', 'p2', 'p3', 'p4', 'p5']],
    ['mysql -p', 'mysql -u root -pS3cr3t db', ['S3cr3t']],
    ['mysqldump -p', 'mysqldump -h h -pXyZ123 db > a.sql', ['XyZ123']],
    ['curl -u', 'curl -u alice:wonderland https://api.x.com', ['wonderland']],
    ['curl --user', 'curl --user "bob:b0bpw" https://api.x.com', ['b0bpw']],
    ['URL @ 포함 비밀번호', 'psql postgres://user:p@ss@db.host:5432/app', ['p@ss', 'user:p']],
    ['Bearer', 'Authorization: Bearer abc.def.ghi', ['abc.def.ghi']],
    ['aws_secret_access_key', 'aws_secret_access_key=wJalrXUtnFEMI', ['wJalrXUtnFEMI']],
    ['X-Api-Key 헤더', 'curl -H "X-Api-Key: k3y-v4lue" x', ['k3y-v4lue']],
  ];
  for (const [name, input, secrets] of contextual) {
    test(`문맥 패턴: ${name}`, () => {
      const out = mask(input);
      for (const s of secrets) assert.ok(!out.includes(s), `${s} 노출: ${out}`);
    });
  }

  test('URL 마스킹 후 host는 남음', () => {
    assert.equal(mask('postgres://user:p@ss@db.host:5432/app'), 'postgres://***@db.host:5432/app');
  });

  test('오탐 방지: 일반 명령·URL은 그대로', () => {
    for (const ok of [
      'mkdir -p src/a',
      'git log -p',
      'git log -p -- src/a.ts',
      'cp -p a b && mkdir -p dir',
      'https://github.com/KUSITMS-BOTEM/BOTEM-FE/pull/3',
      'http://localhost:3000/login?next=/a',
      'git clone git@github.com:KUSITMS-BOTEM/x.git',
      'pnpm test -- --run',
      'git add -u',
    ]) {
      assert.equal(mask(ok), ok);
    }
  });

  test('frontmatter branch 값도 마스킹', () => {
    const b = 'feat/ghp_' + 'A'.repeat(36);
    const { md } = renderSession(SID8, [{ ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'x', branch: b }]);
    const fm = md.split('\n').filter((l) => l.startsWith('branch: ') || l.startsWith('# '));
    assert.equal(fm.length, 2);
    for (const l of fm) assert.ok(!l.includes('A'.repeat(36)), l);
    assert.match(md, /^branch: "feat\/\*\*\*"$/m);
  });
});

describe('DataviewJS 무력화 (M2)', () => {
  test('```dataviewjs / ~~~dataviewjs / 인용 안 펜스 → text, 인라인 `$= 이스케이프', () => {
    const src = [
      '```dataviewjs',
      'app.vault.delete()',
      '```',
      '~~~ DataviewJS',
      '> ```dataviewjs',
      'run `$= dv.current()` and ``  $=x``',
    ].join('\n');
    const out = defang(src);
    assert.doesNotMatch(out, /dataviewjs/i);
    assert.match(out, /^```text$/m);
    assert.match(out, /^~~~text$/m);
    assert.match(out, /^> ```text$/m);
    assert.doesNotMatch(out, /`\s*\$=/);
  });

  test('렌더된 md의 prompt·cmd에 실행 가능한 dataviewjs가 남지 않음', () => {
    const payload = '```dataviewjs\ndv.paragraph(1)\n```\n`$= 1+1`';
    const { md } = renderSession(SID8, [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: payload, branch: 'main' },
      { ts: '2026-10-13T01:00:01.000Z', type: 'cmd', cmd: payload, branch: 'main' },
    ]);
    assert.doesNotMatch(md, /dataviewjs/i);
    assert.doesNotMatch(md, /`\s*\$=/);
  });
});

describe('cmd 코드 펜스 길이 (L6)', () => {
  test('가장 긴 백틱 연속 + 1 (최소 3)', () => {
    assert.equal(fenceFor('echo a'), '```');
    assert.equal(fenceFor('a ``` b'), '````');
    assert.equal(fenceFor('x `````` y'), '```````');
  });

  test('백틱 6개가 든 여러 줄 cmd가 펜스를 탈출하지 못함', () => {
    const cmd = 'cat <<EOF\n``````\n# 탈출?\nEOF';
    const { md } = renderSession(SID8, [{ ts: '2026-10-13T01:00:00.000Z', type: 'cmd', cmd, branch: 'main' }]);
    assert.match(md, /\n {2}```````\n {2}cat <<EOF\n {2}``````\n {2}# 탈출\?\n {2}EOF\n {2}```````/);
  });
});

describe('프로젝트별 opt-in 설정 (L5)', () => {
  const seed = (dir) =>
    writeJsonl(join(logRoot(dir), 'main', `2026-10-13_${SID8}.jsonl`), [
      { ts: '2026-10-13T01:00:00.000Z', type: 'prompt', content: 'a', branch: 'main' },
    ]);

  test('설정 파일 없음 → not-configured, gh 호출·매니페스트·마커 없음, 훅 exit 0', async () => {
    const dir = makeProject('main', { config: null });
    seed(dir);
    const fake = fakeGh();
    assert.equal((await exportSession(SID8, { dir, gh: fake.gh })).status, 'not-configured');
    assert.equal(fake.calls.length, 0);
    assert.equal(existsSync(join(logRoot(dir), MANIFEST)), false);
    const end = runHook('session-end.mjs', { session_id: SID }, { dir, env: { PATH: '' } });
    assert.equal(end.status, 0);
    assert.equal(existsSync(join(logRoot(dir), ENDED_DIR)), false);
  });

  test('형식 검증: repo 패턴, pathPrefix의 .. / 선행 / / 역슬래시 거부', () => {
    const cases = [
      [{ repo: 'a/b', pathPrefix: 'FE/session-log' }, { repo: 'a/b', pathPrefix: 'FE/session-log' }],
      [{ repo: 'a/b', pathPrefix: 'logs/' }, { repo: 'a/b', pathPrefix: 'logs' }],
      [{ repo: 'a/b/c', pathPrefix: 'x' }, null],
      [{ repo: 'a b/c', pathPrefix: 'x' }, null],
      [{ repo: '../x', pathPrefix: 'x' }, null],
      [{ repo: 'a/b', pathPrefix: '../x' }, null],
      [{ repo: 'a/b', pathPrefix: 'x/../../y' }, null],
      [{ repo: 'a/b', pathPrefix: '/abs' }, null],
      [{ repo: 'a/b', pathPrefix: 'a\\b' }, null],
      [{ repo: 'a/b' }, null],
    ];
    for (const [cfg, expected] of cases) {
      const dir = makeProject('main', { config: cfg });
      assert.deepEqual(loadConfig(dir), expected, JSON.stringify(cfg));
    }
    const broken = makeProject('main', { config: null });
    writeFileSync(join(broken, '.session-export.json'), '{not json', 'utf8');
    assert.equal(loadConfig(broken), null);
  });

  test('설정의 repo·pathPrefix로 업로드', async () => {
    const dir = makeProject('main', { config: { repo: 'org/notes', pathPrefix: 'BE/logs' } });
    seed(dir);
    const fake = fakeGh();
    const r = await exportSession(SID8, { dir, gh: fake.gh, sleep: noSleep });
    assert.equal(r.status, 'uploaded');
    assert.equal(r.mdPath, `BE/logs/main/2026-10-13_${SID8}.md`);
    assert.ok(fake.calls.some((c) => c.args.includes(`repos/org/notes/contents/BE/logs/main/2026-10-13_${SID8}.md`)));
  });

  test('기본 테스트 설정과 동일 스키마', () => {
    assert.deepEqual(loadConfig(makeProject('main')), TEST_CONFIG);
  });
});
