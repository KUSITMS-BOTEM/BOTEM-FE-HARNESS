#!/usr/bin/env node
// PreToolUse(Bash|PowerShell|Skill): /quality-review 없이 PR을 작성하려 하면 차단.
//
// check-cli-security.mjs와 분리한 이유 — 그쪽은 "보안 차단 규칙의 단일 소스"이고
// 여기는 워크플로 게이팅이라 관심사가 다르다.
//
// 한계: GitHub 웹 UI로 PR을 만들면 이 훅은 발동하지 않는다 (훅은 이 세션 안에서만 관측 가능).
import { readFileSync } from "node:fs";
import { readSession } from "./session-state.mjs";

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const tn = payload?.tool_name;
const cmd = payload?.tool_input?.command ?? payload?.tool_input?.Command ?? "";

const isPrAttempt =
  ((tn === "Bash" || tn === "PowerShell") && /gh\s+pr\s+create/i.test(cmd)) ||
  (tn === "Skill" && payload?.tool_input?.skill === "pr");

if (!isPrAttempt) process.exit(0);

const { skills } = readSession(payload?.session_id);
if (skills.includes("quality-review")) process.exit(0);

process.stderr.write(
  "[pr gate] 차단: 이번 세션에 /quality-review 미실행 — 먼저 실행해 지적사항을 처리한 뒤 PR을 작성할 것.\n",
);
process.exit(2);
