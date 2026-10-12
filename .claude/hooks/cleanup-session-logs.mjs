#!/usr/bin/env node
// /sessionlog로 처리되지 않은 채 오래된 세션 로그를 자동 정리
import { existsSync, readdirSync, statSync, unlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const retentionDays = 14;
const root = '.dev/session-logs';
if (!existsSync(root)) process.exit(0);

const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
let deleted = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      if (statSync(full).mtimeMs < cutoff) {
        unlinkSync(full);
        deleted++;
      }
    }
  }
}
walk(root);

function countFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    count += entry.isDirectory() ? countFiles(full) : 1;
  }
  return count;
}

for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const full = join(root, entry.name);
  if (countFiles(full) === 0) {
    rmSync(full, { recursive: true, force: true });
  }
}

if (deleted > 0) {
  process.stdout.write(
    `[session-log cleanup] ${retentionDays}일 지난 로그 ${deleted}개 삭제\n`
  );
}
