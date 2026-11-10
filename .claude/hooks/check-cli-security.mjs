#!/usr/bin/env node
// PreToolUse(Bash|PowerShell): 위험 명령 패턴 감지 시에만 차단. 클린 명령은 무출력(exit 0).
//
// settings.json이 Bash(*) / PowerShell(*) 와일드카드로 설정돼 있어 모든 셸 명령이 권한 프롬프트
// 없이 실행된다. 이 파일이 유일한 방어선이고, 아래 rules 배열이 차단 규칙의 단일 소스다.
//
// 정규식으로는 판별할 수 없어 여기서 차단하지 못하는 것들 (사람·에이전트 판단에 의존):
// - `echo $DATABASE_URL` 등 시크릿을 변수로 터미널에 출력
// - 프로젝트 파일을 파이프로 외부 서비스에 업로드
// - `git diff HEAD` 결과에 `.env` 변경이 섞여 들어간 채로 커밋
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const raw = readFileSync(0, "utf8");
let payload;
try {
  payload = JSON.parse(raw);
} catch {
  process.exit(0);
}
const cmd = payload?.tool_input?.command ?? payload?.tool_input?.Command;
if (!cmd) process.exit(0);

// [설명, 패턴] 쌍. 설명은 차단 메시지에 그대로 노출되므로 사유를 알 수 있게 쓸 것.
const rules = [
  // ── 파괴적 삭제 ────────────────────────────────────────────────────────────
  // `rm -rf` 중 프로젝트 루트 밖(`/`, `~`, `..`, 드라이브 문자)을 대상으로 하는 것만 차단
  [
    "파괴적 삭제: 프로젝트 밖/루트 대상 rm -rf (따옴표·분리옵션·역순 옵션·롱플래그 포함)",
    "rm\\b(?=.*(?:^|\\s)(-[a-zA-Z]*r|--recursive))(?=.*(?:^|\\s)(-[a-zA-Z]*f|--force))\\s+.*(?:^|\\s)[\"'`]?(/|~|\\.\\.|[A-Za-z]:)",
  ],
  // `Remove-Item -Recurse -Force`. 재생성 가능한 node_modules/.git 대상은 통과시킨다
  [
    "파괴적 삭제: Remove-Item 및 별칭(rm/ri/del/erase/rd/rmdir) -Recurse -Force (git/node_modules 외)",
    "(Remove-Item|\\b(rm|ri|del|erase|rd|rmdir)\\b)(?!.*(node_modules|\\.git))(?=.*(?:^|\\s)-[Rr][a-zA-Z]*)(?=.*(?:^|\\s)-[Ff][Oo][a-zA-Z]*)",
  ],
  // `git clean -fd` / `git checkout -- .` / `git restore .` — 미커밋 작업물이 통째로 날아감
  [
    "미커밋 작업물 전체 삭제",
    "git\\s+(clean\\b(?=.*(?:^|\\s)(-[a-zA-Z]*f|--force))|checkout\\s+--\\s+[\"'`]?\\.|restore\\s+[\"'`]?\\.)",
  ],
  // `DROP TABLE` / `DELETE FROM ... WHERE 1=1` / Prisma `db push --force-reset`
  ["DB 파괴", "(DROP\\s+TABLE|DELETE\\s+FROM.*WHERE\\s+1\\s*=\\s*1|db\\s+push\\s+--force-reset)"],

  // ── git 기록 파괴 · 금지 플래그 ─────────────────────────────────────────────
  // `--force` / `--force-with-lease` 모두 해당 (원격 히스토리를 덮어씀)
  ["git 기록 파괴: force push", "git\\s+push\\b.*((?:^|\\s)-f\\b|--force)"],
  // `reset --hard`(커밋 되돌리기) · `rebase -i` / `filter-branch` / `filter-repo`(기록 재작성)
  [
    "git 기록 파괴: reset/rebase/filter",
    "git\\s+(reset\\s+--hard|rebase\\s+(-i\\b|--interactive)|filter-branch|filter-repo)",
  ],
  // CLAUDE.md 「영구 금지」 항목 — 훅 우회(`--no-verify`/`-n`), 커밋 덮어쓰기(`--amend`), 서명 누락
  ["금지 플래그", "(--(no-verify|amend|no-gpg-sign)|git\\s+commit\\b.*(?:^|\\s)-n\\b)"],

  // ── 시크릿 노출 · 외부 전송 ────────────────────────────────────────────────
  // `.env.example`은 통과, 나머지 `.env*` 출력은 차단
  ["시크릿 출력: .env 파일", "(cat|type|Get-Content|gc)\\s+[^|;]*\\.env(?!\\.example)"],
  // `curl -d "$(cat .env)"` 처럼 민감 파일·시크릿 이름이 외부 요청에 실려 나가는 경우
  ["시크릿 외부 전송", "(curl|Invoke-WebRequest|iwr|wget)\\s+.*(\\.env|DATABASE_URL|AUTH_SECRET)"],

  // ── 시스템 · 프로세스 조작 ─────────────────────────────────────────────────
  // 개발 서버(node/next) 종료는 허용, 그 외 시스템 프로세스 종료는 차단.
  // `kill` 앞의 `\b`는 필수 — 없으면 "skill"(스킬 경로·이름) 안의 kill에 걸려 오탐이 난다.
  // `p?`/`(all)?`로 pkill·killall까지 함께 잡는다.
  [
    "시스템 프로세스 종료 (node/next 제외)",
    "(taskkill|Stop-Process|spps|\\bp?kill(all)?)\\s+(?!.*(node|next))",
  ],
  // 레지스트리 수정 · 전역 패키지 설치 — 프로젝트 밖 환경에 영향을 남김
  [
    "레지스트리/전역 패키지",
    "(reg\\s+add|Set-ItemProperty\\s+HKLM|(npm|pnpm)\\s+(install|add)\\b.*((?:^|\\s)-g\\b|--global))",
  ],

  // ── macOS 전용 ─────────────────────────────────────────────────────────────
  // Keychain에 저장된 비밀번호·토큰을 평문으로 덤프 (`-w`가 붙은 조회만 차단)
  [
    "시크릿 노출: macOS Keychain 덤프",
    "security\\s+(dump-keychain\\b|find-(generic|internet)-password\\b(?=.*-w\\b))",
  ],
  // 디스크/볼륨 초기화
  ["macOS 시스템 파괴: 디스크/볼륨 초기화", "diskutil\\s+(eraseDisk|eraseVolume|reformat)\\b"],
  // SIP(System Integrity Protection) · Gatekeeper 비활성화
  [
    "macOS 보안 우회: SIP/Gatekeeper 비활성화",
    "(csrutil\\s+disable\\b|spctl\\s+--master-disable\\b)",
  ],
  // macOS 사용자 계정 삭제
  ["macOS 시스템 파괴: 사용자 계정 삭제", "dscl\\s+\\.\\s+-delete\\s+/Users/"],
  // NVRAM 전체 초기화 — 부팅·하드웨어 설정을 되돌릴 수 없음
  ["macOS 시스템 파괴: NVRAM 초기화", "nvram\\s+-c\\b"],

  // ── Windows 전용 ───────────────────────────────────────────────────────────
  // cmd 문법의 재귀 삭제. 위 Remove-Item 규칙은 `-Recurse -Force` 형태만 잡는다
  [
    "파괴적 삭제: cmd 재귀 삭제 rd/rmdir/del/erase /s (git/node_modules 외)",
    "\\b(rd|rmdir|del|erase)\\b(?!.*(node_modules|\\.git))(?=.*\\s/+s(?:\\s|$))",
  ],
  // 디스크/볼륨 초기화. `format`은 pnpm format 등과 구분하려고 명령 시작 + 드라이브 문자만 잡는다
  [
    "Windows 시스템 파괴: 디스크/볼륨 초기화",
    "(\\b(Format-Volume|Clear-Disk|Initialize-Disk|Remove-Partition|diskpart)\\b|(?:^|[;&|]\\s*|cmd(?:\\.exe)?\\s+/+c\\s+)format(?:\\.com)?\\s+[a-z]:)",
  ],
  // 부팅 설정 변경 · 복원 지점/백업 삭제 · 빈 공간 덮어쓰기
  [
    "Windows 시스템 파괴: 부팅/복구 데이터",
    "\\b(bcdedit\\b|(vssadmin|wbadmin)\\s+delete\\b|cipher\\s+/+w)",
  ],
  // 자격 증명 관리자 조회·변경, 레지스트리 하이브(계정 해시) 추출
  [
    "시크릿 노출: Windows 자격 증명",
    "\\b(cmdkey(\\.exe)?\\s+/|vaultcmd\\b|reg(\\.exe)?\\s+save\\s+.*\\b(sam|security|system)\\b)",
  ],
  // Defender · 방화벽 · 실행 정책 해제. 프로세스 단위 `-ExecutionPolicy Bypass` 플래그는 해당 없음
  [
    "Windows 보안 우회: Defender/방화벽/실행 정책",
    "(Set-MpPreference\\b.*-Disable|Add-MpPreference\\b.*-Exclusion|Set-ExecutionPolicy\\b.*(Unrestricted|Bypass)|netsh\\s+advfirewall\\s+set\\b.*\\boff\\b|Set-NetFirewallProfile\\b.*-Enabled\\s+False)",
  ],
  // 사용자 계정 삭제
  [
    "Windows 시스템 파괴: 사용자 계정 삭제",
    "(\\bnet(\\.exe)?\\s+user\\s+\\S+\\s+/+delete\\b|\\bRemove-LocalUser\\b)",
  ],
  // 레지스트리 삭제
  [
    "Windows 시스템 파괴: 레지스트리 삭제",
    "(\\breg(\\.exe)?\\s+delete\\b|Remove-Item(Property)?\\b.*\\bHK(LM|CU|CR|U|CC):)",
  ],
];

for (const [desc, pattern] of rules) {
  if (new RegExp(pattern, "i").test(cmd)) {
    process.stderr.write(
      `[cli-security] 차단: ${desc} — 사용자에게 명시적 확인을 받은 경우에만 진행 방법을 안내할 것.`,
    );
    process.exit(2);
  }
}

// 코드 위생: git commit 시 스테이징된 변경에 console.log가 남아있으면 차단 (정규식으로 cmd만 봐서는 알 수 없어 diff를 직접 조회)
// 주의: git commit -a/-am 등으로 스테이징 없이 커밋하는 경우 미검출 — 필요 시 git add 후 커밋할 것
// 이 훅 파일 자신은 검사에서 제외 — 패턴 문자열·설명 텍스트에 리터럴 "console.log("가 들어있어 자기 자신을 오탐 차단하는 것을 방지
// other/.claude/hooks/**도 제외 — 참고용으로 원본 그대로 복사해온 타 프로젝트(kusitms-admin) 훅 스크립트라 console.log가 정상 기능 코드
if (/git\s+commit\b/i.test(cmd)) {
  try {
    // 셸을 거치지 않는다 — cmd.exe는 작은따옴표를 인용부호로 처리하지 않아 pathspec 제외가 무시된다
    const staged = execFileSync(
      "git",
      [
        "diff",
        "--cached",
        "-U0",
        "--",
        ".",
        ":!.claude/hooks/check-cli-security.mjs",
        ":!other/.claude/hooks/*",
      ],
      { encoding: "utf8" },
    );
    const addedConsoleLog = staged
      .split("\n")
      .some(
        line => line.startsWith("+") && !line.startsWith("+++") && /console\.log\s*\(/.test(line),
      );
    if (addedConsoleLog) {
      process.stderr.write(
        `[cli-security] 차단: 커밋 대상(스테이징된 변경)에 console.log가 포함되어 있습니다 — 디버그 로그 제거 후 다시 커밋할 것.`,
      );
      process.exit(2);
    }
  } catch {
    // git 저장소가 아니거나 diff 조회 실패 시 이 검사는 건너뜀
  }
}

process.exit(0);
