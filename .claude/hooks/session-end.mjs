#!/usr/bin/env node
// SessionEnd(/clear 포함): .ended 마커를 남기고 업로드는 detached 자식에게 넘긴 뒤 즉시 종료.
//
// SessionEnd 훅은 timeout이 짧아 여기서 네트워크를 기다리면 업로드가 잘린다.
// 자식에게는 stdin이 아니라 인자로 sid를 넘긴다 (부모가 먼저 죽어도 안전).
// 업로드 설정(.session-export.json)이 없는 프로젝트에서는 아무것도 하지 않는다.
// 어떤 경우에도 exit 0 — 세션 종료를 막지 않는다.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logRoot, projectDir, sid8 } from './lib/log-path.mjs';
import { ENDED_DIR, isDisabled, loadConfig } from './lib/session-export.mjs';

try {
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  const sid = sid8(payload?.session_id);
  if (sid && !isDisabled() && loadConfig()) {
    const endedDir = join(logRoot(), ENDED_DIR);
    mkdirSync(endedDir, { recursive: true });
    writeFileSync(join(endedDir, sid), new Date().toISOString() + '\n', 'utf8');

    const exportScript = fileURLToPath(new URL('./lib/session-export.mjs', import.meta.url));
    spawn(process.execPath, [exportScript, sid], {
      detached: true,
      stdio: 'ignore',
      cwd: projectDir(),
      windowsHide: true,
    }).unref();
  }
} catch {}
process.exit(0);
