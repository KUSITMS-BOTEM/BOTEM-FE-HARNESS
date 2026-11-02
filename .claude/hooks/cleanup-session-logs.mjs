#!/usr/bin/env node
// SessionStart: 세션 로그 업로드 재시도 + 오래된 jsonl 정리
//
// stdout 출력 금지 — SessionStart의 stdout은 Claude 컨텍스트에 주입된다. 알림은 stderr로만.
//
// 정리 규칙 (원본 무손실 원칙):
//  - 14일 경과 + export-state상 업로드 완료 → 삭제
//  - 30일 경과 → 업로드 여부와 무관하게 삭제 (디스크 보호, 미업로드면 stderr 경고)
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { logRoot, projectDir, sid8 } from "./lib/log-path.mjs";
import {
  ENDED_DIR,
  isDisabled,
  isFragmentUploaded,
  loadConfig,
  listFragments,
  readManifest,
  retryCandidates,
} from "./lib/session-export.mjs";

const DAY_MS = 24 * 60 * 60 * 1000;
const retentionDays = 14;
const forceDeleteDays = 30;

let payload = {};
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {}
const currentSid = sid8(payload?.session_id);

const root = logRoot();
if (!existsSync(root)) process.exit(0);

// resume한 세션은 다시 살아 있으므로 재시도 대상에서 빠지게 마커 삭제
if (payload?.source === "resume" && currentSid) {
  rmSync(join(root, ENDED_DIR, currentSid), { force: true });
}

// ── 정리 ──
const now = Date.now();
const manifest = readManifest(root);
let deleted = 0;
const unuploaded = [];
for (const f of listFragments(root)) {
  const age = now - f.mtimeMs;
  const uploaded = isFragmentUploaded(manifest, f);
  if (age > forceDeleteDays * DAY_MS || (age > retentionDays * DAY_MS && uploaded)) {
    unlinkSync(f.abs);
    deleted++;
    if (!uploaded) unuploaded.push(f.rel);
  }
}

function countFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    count += entry.isDirectory() ? countFiles(full) : 1;
  }
  return count;
}

for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
  const full = join(root, entry.name);
  if (countFiles(full) === 0) {
    rmSync(full, { recursive: true, force: true });
  }
}

// ── 재시도 (정리 후 남은 조각만): 대상 sid 전부를 detached 자식 1개에 넘기고 기다리지 않음 ──
if (!isDisabled() && loadConfig()) {
  const targets = retryCandidates(root, { exclude: currentSid });
  if (targets.length > 0) {
    const exportScript = fileURLToPath(new URL("./lib/session-export.mjs", import.meta.url));
    spawn(process.execPath, [exportScript, ...targets], {
      detached: true,
      stdio: "ignore",
      cwd: projectDir(),
      windowsHide: true,
    }).unref();
  }
}

if (unuploaded.length > 0) {
  process.stderr.write(
    `[session-log cleanup] 경고: ${forceDeleteDays}일간 업로드되지 않은 로그 ${unuploaded.length}개 삭제 — ${unuploaded.join(", ")}\n`,
  );
}
if (deleted > 0) {
  process.stderr.write(`[session-log cleanup] 오래된 로그 ${deleted}개 삭제\n`);
}
