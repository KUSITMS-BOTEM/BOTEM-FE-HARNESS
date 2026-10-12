#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(0, 'utf8'));

let branch = '';
try {
  branch = execSync('git branch --show-current', {
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .toString()
    .trim();
} catch {}
branch = branch.replace(/[/\\:]/g, '-');

const sid = (data.session_id ?? '').slice(0, 8);
const dir = `.dev/session-logs/${branch}`;
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const log = `${dir}/${dateStr}_${sid}.jsonl`;

const tn = data.tool_name;
let entry = null;
if (tn === 'Write' || tn === 'Edit') {
  entry = {
    ts: now.toISOString(),
    type: 'file',
    action: tn.toLowerCase(),
    path: data.tool_input?.file_path,
  };
} else if (tn === 'Bash' || tn === 'PowerShell') {
  const cmd = data.tool_input?.command ?? data.tool_input?.Command;
  entry = { ts: now.toISOString(), type: 'cmd', tool: tn, cmd };
} else if (tn === 'Skill') {
  // 리뷰 게이트(stop-review-gate·pre-pr-gate)가 "이번 세션에 어떤 스킬이 돌았는지" 판정하는 근거
  entry = {
    ts: now.toISOString(),
    type: 'skill',
    skill: data.tool_input?.skill,
  };
}

if (entry) {
  appendFileSync(log, JSON.stringify(entry) + '\n', 'utf8');
}
