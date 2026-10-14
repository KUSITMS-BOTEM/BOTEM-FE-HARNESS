#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { appendLogEntry } from './lib/log-path.mjs';

const data = JSON.parse(readFileSync(0, 'utf8'));

const now = new Date();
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
  appendLogEntry(data.session_id, entry);
}
