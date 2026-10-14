#!/usr/bin/env node
// 세션 로그 jsonl → md 렌더 → BOTEM-PLAN 업로드
// SessionEnd 자식 · SessionStart 재시도 · /sessionlog 수동 재업로드 공용. 사용: node session-export.mjs <sid8> [...]
//
// 원칙: jsonl은 절대 이동·삭제하지 않는다 (게이트가 같은 파일을 읽음).
// 매번 조각 전체를 다시 렌더해 덮어쓰므로 resume·재시도로 여러 번 올려도 결과가 같다 (멱등).
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { branchKey, logRoot, projectDir } from './log-path.mjs';
import { mask } from './mask.mjs';

export const CONFIG_FILE = '.session-export.json';
export const MANIFEST = '.export-state.json';
export const ENDED_DIR = '.ended';
export const IDLE_MS = 30 * 60 * 1000;
export const BACKOFF_MS = [1000, 2000, 4000, 8000];

const FRAGMENT_RE = /^\d{4}-\d{2}-\d{2}_([^_]+)\.jsonl$/;

export const isDisabled = () => process.env.BOTEM_SESSION_EXPORT === '0';

// 업로드 대상은 프로젝트별 opt-in — 하네스는 여러 레포가 공유하므로 설정 파일이 있는 프로젝트만 올린다.
// <projectDir>/.session-export.json = { "repo": "owner/name", "pathPrefix": "FE/session-log" }
// (.claude는 하네스로 가는 심볼릭 링크라 프로젝트 루트에 둔다.) 없거나 형식이 틀리면 null
export function loadConfig(dir = projectDir()) {
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(join(dir, CONFIG_FILE), 'utf8'));
  } catch {
    return null;
  }
  const { repo, pathPrefix } = cfg ?? {};
  if (typeof repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return null;
  if (repo.split('/').some((seg) => seg === '.' || seg === '..')) return null;
  if (typeof pathPrefix !== 'string') return null;
  const prefix = pathPrefix.replace(/\/+$/, '');
  if (!prefix || prefix.startsWith('/') || prefix.includes('\\')) return null;
  if (prefix.split('/').some((seg) => seg === '' || seg === '.' || seg === '..')) return null;
  return { repo, pathPrefix: prefix };
}

// ── 조각 수집 ─────────────────────────────────────────────

// 모든 jsonl 조각. 루트 직속 파일은 헬퍼 도입 전 detached HEAD 로그라 '' 브랜치로 본다
export function listFragments(root) {
  const out = [];
  if (!existsSync(root)) return out;
  (function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue; // .ended, .export-state.json
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile()) {
        const m = FRAGMENT_RE.exec(e.name);
        if (!m) continue;
        const rel = relative(root, full).split(sep).join('/');
        const cut = rel.lastIndexOf('/');
        const st = statSync(full);
        out.push({
          abs: full,
          rel,
          sid8: m[1],
          dirName: cut < 0 ? '' : rel.slice(0, cut),
          size: st.size,
          mtimeMs: st.mtimeMs,
        });
      }
    }
  })(root);
  return out;
}

// 한 세션의 조각을 읽어 ts 순으로 병합. size는 렌더에 쓴 바이트 스냅샷이다
export function readSessionEntries(root, sid) {
  const fragments = [];
  const entries = [];
  for (const f of listFragments(root).filter((x) => x.sid8 === sid)) {
    const buf = readFileSync(f.abs);
    fragments.push({ ...f, size: buf.length });
    for (const line of buf.toString('utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const e = JSON.parse(line);
        // branch 필드가 없는 구 jsonl은 디렉터리명(치환본)으로 채움
        entries.push({ ...e, branch: e.branch ?? f.dirName });
      } catch {}
    }
  }
  entries.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  return { fragments, entries };
}

// ── 렌더 ─────────────────────────────────────────────────

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
function kst(ts) {
  const iso = new Date(Date.parse(ts) + KST_OFFSET_MS).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

// /sessionlog 챕터 규칙: prompt가 챕터 기준점, 이후 액션을 다음 prompt 전까지 묶는다
export function buildChapters(entries) {
  const chapters = [];
  let current = null;
  for (const e of entries) {
    if (e.type === 'prompt') {
      if (current) chapters.push(current);
      current = { prompt: e.content ?? '', actions: [] };
    } else if (e.type === 'file' || e.type === 'cmd' || e.type === 'skill') {
      if (!current) current = { prompt: null, actions: [] }; // 첫 프롬프트 이전 액션
      current.actions.push(e);
    }
    // gate 마커 등은 렌더 제외
  }
  if (current) chapters.push(current);
  return chapters;
}

// Obsidian에서 DataviewJS가 켜져 있으면 ```dataviewjs 블록과 인라인 `$= 가 실행된다 → 무력화.
// 펜스(``` / ~~~, 인용 `> ` 안 포함)의 info string을 text로 바꾸고, 인라인 `$= 앞에 ZWSP를 넣는다.
export function defang(text) {
  return text
    .replace(/^([ \t>]*)(`{3,}|~{3,})[ \t]*dataviewjs\b/gim, '$1$2text')
    .replace(/(`+)(\s*)\$=/g, '$1\u200b$2$=');
}

const clean = (v) => defang(mask(String(v ?? '')));

// 내용 속 가장 긴 백틱 연속보다 1개 긴 펜스 (최소 3)
export function fenceFor(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((r) => r.length));
  return '`'.repeat(Math.max(3, longest + 1));
}

function renderAction(e) {
  if (e.type === 'file') return `- 📝 ${e.action}: ${clean(e.path)}`;
  if (e.type === 'skill') return `- 🧩 skill: ${clean(e.skill)}`;
  const cmd = clean(e.cmd);
  if (!cmd.includes('\n')) return `- ⚡ cmd: ${cmd}`;
  const fence = fenceFor(cmd);
  const body = cmd
    .split('\n')
    .map((l) => `  ${l}`)
    .join('\n');
  return `- ⚡ cmd:\n\n  ${fence}\n${body}\n  ${fence}`;
}

function renderChapter(ch, n) {
  const lines = [];
  if (ch.prompt === null) {
    lines.push(`### ${n}. (프롬프트 이전 액션)`);
  } else {
    const prompt = clean(ch.prompt);
    const firstLine = prompt.split('\n').find((l) => l.trim()) ?? '';
    const title = firstLine.length > 80 ? `${firstLine.slice(0, 80)}…` : firstLine;
    lines.push(`### ${n}. ${title}`);
    // 제목에 다 담기지 않으면 원문 전체를 인용으로 남긴다
    if (title !== prompt.trim()) {
      lines.push('', ...prompt.split('\n').map((l) => `> ${l}`));
    }
  }
  lines.push('');
  if (ch.actions.length === 0) lines.push('- (액션 없음)');
  else lines.push(...ch.actions.map(renderAction));
  return lines.join('\n');
}

export function renderSession(sid, entries, pathPrefix = 'FE/session-log') {
  const first = entries[0];
  const { date, time } = kst(first.ts);
  const key = branchKey(first.branch);
  const branch = clean(first.branch);
  const keys = [...new Set(entries.map((e) => branchKey(e.branch)))];
  const q = (s) => JSON.stringify(s);
  const md = [
    '---',
    'type: session-log',
    `date: ${date}`,
    `branch: ${q(branch)}`,
    `branch_key: ${q(key)}`,
    `branch_keys: [${keys.map(q).join(', ')}]`,
    `session: ${q(sid)}`,
    'tags: [fe, session-log]',
    '---',
    '',
    `# ${branch || key} · ${date} ${time}`,
    '',
    '## Session Flow',
    '',
    buildChapters(entries)
      .map((ch, i) => renderChapter(ch, i + 1))
      .join('\n\n'),
    '',
  ].join('\n');
  return { md, mdPath: `${pathPrefix}/${key}/${date}_${sid}.md` };
}

// ── 매니페스트 (.export-state.json) ─────────────────────────

export function readManifest(root) {
  try {
    return JSON.parse(readFileSync(join(root, MANIFEST), 'utf8'));
  } catch {
    return {};
  }
}

// SessionEnd 자식과 SessionStart 재시도 자식이 동시에 쓸 수 있어 직전 재읽기 → 병합 → tmp+rename
export function writeManifestEntry(root, sid, record) {
  const file = join(root, MANIFEST);
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const merged = { ...readManifest(root), [sid]: record };
  try {
    writeFileSync(tmp, JSON.stringify(merged, null, 2) + '\n', 'utf8');
    renameSync(tmp, file);
  } catch (err) {
    rmSync(tmp, { force: true });
    throw err;
  }
}

export function isFragmentUploaded(manifest, frag) {
  return manifest[frag.sid8]?.fragments?.[frag.rel] === frag.size;
}

function needsUpload(manifest, frags) {
  return frags.some((f) => !isFragmentUploaded(manifest, f));
}

// 재시도 대상: 업로드 안 된 변경이 있고, (.ended 마커가 있거나 모든 조각이 30분 이상 비활성)
// — 다른 터미널에서 살아 있는 세션의 로그를 가로채지 않기 위한 조건.
// 의도된 동작: resume으로 .ended 마커가 지워진 세션도 30분 이상 비활성이면 재업로드될 수 있다.
// 업로드가 멱등(전체 재렌더 덮어쓰기)이라 무해하다.
export function retryCandidates(root, { now = Date.now(), exclude } = {}) {
  const manifest = readManifest(root);
  const bySid = new Map();
  for (const f of listFragments(root)) {
    if (!bySid.has(f.sid8)) bySid.set(f.sid8, []);
    bySid.get(f.sid8).push(f);
  }
  const out = [];
  for (const [sid, frags] of bySid) {
    if (sid === exclude || !needsUpload(manifest, frags)) continue;
    const ended = existsSync(join(root, ENDED_DIR, sid));
    if (ended || frags.every((f) => now - f.mtimeMs >= IDLE_MS)) out.push(sid);
  }
  return out;
}

// ── gh api 업로드 ─────────────────────────────────────────

// 테스트에서 가짜 gh를 주입할 수 있게 (args, stdin) → { code, stdout, stderr } 형태로 감싼다
export function defaultGh(args, input) {
  const r = spawnSync('gh', args, {
    input,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  });
  return { code: r.error ? null : r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

// gh api는 HTTP 오류 시 exit 1 + stderr에 "(HTTP 404)" 형태로 상태를 남긴다
function httpStatus(r) {
  if (r.code === 0) return 200;
  const m = /HTTP (\d{3})/.exec(r.stderr ?? '');
  return m ? Number(m[1]) : 0;
}

export async function putFile(repo, mdPath, md, message, { gh = defaultGh, sleep = defaultSleep } = {}) {
  const url = `repos/${repo}/contents/${mdPath.split('/').map(encodeURIComponent).join('/')}`;
  const content = Buffer.from(md, 'utf8').toString('base64');
  for (let attempt = 0; ; attempt++) {
    const get = gh(['api', url]);
    const getStatus = httpStatus(get);
    let sha;
    if (getStatus === 200) {
      let cur;
      try {
        cur = JSON.parse(get.stdout);
      } catch {
        return { ok: false, reason: 'GET 응답 파싱 실패' };
      }
      // 내용이 같으면 빈 커밋을 만들지 않는다
      if (cur.content && Buffer.from(cur.content, 'base64').toString('utf8') === md) {
        return { ok: true, unchanged: true };
      }
      sha = cur.sha;
    } else if (getStatus !== 404) {
      return { ok: false, reason: `GET ${getStatus || 'error'}` };
    }

    const body = JSON.stringify(sha ? { message, content, sha } : { message, content });
    const put = gh(['api', '--method', 'PUT', url, '--input', '-'], body);
    const putStatus = httpStatus(put);
    if (putStatus === 200) return { ok: true };
    // 동시 PUT으로 sha가 어긋남 → sha 재조회부터 다시
    if ((putStatus === 409 || putStatus === 422) && attempt < BACKOFF_MS.length) {
      await sleep(BACKOFF_MS[attempt]);
      continue;
    }
    return { ok: false, reason: `PUT ${putStatus || 'error'}` };
  }
}

// ── export ───────────────────────────────────────────────

export async function exportSession(sid, { dir = projectDir(), gh = defaultGh, sleep } = {}) {
  if (isDisabled()) return { status: 'disabled' };
  const config = loadConfig(dir);
  if (!config) return { status: 'not-configured' };
  const root = logRoot(dir);
  const { fragments, entries } = readSessionEntries(root, sid);
  if (!sid || entries.length === 0) return { status: 'empty' };
  if (gh(['auth', 'status']).code !== 0) return { status: 'no-gh' };

  const rendered = renderSession(sid, entries, config.pathPrefix);
  // 최초 export 경로를 고정 — 오래된 조각이 정리된 뒤 resume해도 같은 md를 갱신
  const mdPath = readManifest(root)[sid]?.mdPath ?? rendered.mdPath;
  const res = await putFile(config.repo, mdPath, rendered.md, `[DOCS] session-log ${mdPath}`, { gh, sleep });
  if (!res.ok) return { status: 'failed', reason: res.reason, mdPath };

  writeManifestEntry(root, sid, {
    mdPath,
    fragments: Object.fromEntries(fragments.map((f) => [f.rel, f.size])),
    uploadedAt: new Date().toISOString(),
  });
  rmSync(join(root, ENDED_DIR, sid), { force: true });
  return { status: 'uploaded', repo: config.repo, mdPath, unchanged: !!res.unchanged };
}

function isMain() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  let failed = false;
  for (const sid of process.argv.slice(2)) {
    const r = await exportSession(sid);
    if (r.status === 'disabled' || r.status === 'not-configured') break;
    if (r.status === 'no-gh') {
      process.stderr.write('[session-export] gh 미설치/미인증 — 업로드 건너뜀\n');
      break;
    }
    if (r.status === 'uploaded') {
      process.stdout.write(`[session-export] ${sid} → ${r.repo}/${r.mdPath}\n`);
    } else if (r.status === 'empty') {
      process.stderr.write(`[session-export] ${sid}: 세션 로그 없음\n`);
    } else {
      failed = true;
      process.stderr.write(
        `[session-export] ${sid} 업로드 실패 (${r.reason}) — 다음 세션 시작 시 재시도\n`
      );
    }
  }
  process.exit(failed ? 1 : 0);
}
