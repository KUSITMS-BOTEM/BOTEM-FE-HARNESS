// 세션 로그 md 렌더 직전 민감정보 마스킹 — 업로드 전 마지막 방어선
//
// 새 패턴은 이 배열에만 추가한다. [정규식, 치환값] 쌍이며 위에서부터 순서대로 적용된다.
// (토큰 형태를 먼저 지워야 `GITHUB_TOKEN=ghp_...`에서 키=값 규칙이 이미 마스킹된 값만 본다)
const KEY_NAMES =
  "(?:[A-Z0-9_-]*[_-])?(?:API[_-]?KEY|KEY|TOKEN|SECRET|PASSWORD|PASSWD|PASS|PWD|CREDENTIALS?)";

export const MASK_RULES = [
  // PEM 개인키 블록 (END가 잘려 있으면 끝까지)
  [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
    "***PRIVATE KEY***",
  ],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/g, "***"],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, "***"],
  [/\bgsk_[A-Za-z0-9]{20,}/g, "***"],
  [/\bsk-[A-Za-z0-9_-]{20,}/g, "***"], // sk-ant-, sk-proj- 포함
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, "***"],
  [/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g, "***"], // JWT
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, "***"], // Slack
  [/\bAIza[0-9A-Za-z_-]{35}/g, "***"], // Google API key
  [/\bBearer\s+[^\s"'`]+/gi, "Bearer ***"],
  // 키=값 / 키: 값 / "키": "값". 접두어 선택, 대소문자 무시. 키 이름은 남기고 값만 가린다.
  // 따옴표 값은 공백이 있어도 닫는 따옴표까지 통째로 가린다.
  [
    new RegExp(`\\b(${KEY_NAMES})(["']?\\s*[=:]\\s*)(?:"[^"\\n]*"|'[^'\\n]*'|\\S+)`, "gi"),
    "$1$2***",
  ],
  // mysql -pSECRET — `-p`에 값이 붙어 있고 명령이 mysql 계열일 때만.
  // `mkdir -p dir`, `git log -p` 같은 일반 명령의 -p 플래그를 건드리지 않기 위한 제한이다.
  [/\b(mysql|mariadb|mysqladmin|mysqldump)\b([^\n|;&]*?\s)-p(?=\S)\S+/g, "$1$2-p***"],
  // curl -u user:pw / --user user:pw — 사용자명은 남기고 비밀번호만
  [/(\bcurl\b[^\n|;&]*?\s(?:-u|--user)[\s=]+["']?[^\s"':]+):[^\s"']+/g, "$1:***"],
  // scheme://user:pass@host — 비밀번호에 @가 있어도 host 직전의 마지막 @까지 가린다
  [/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/:@]+:[^\s/]*@/gi, "$1***@"],
];

export function mask(text) {
  if (typeof text !== "string") return text;
  return MASK_RULES.reduce((acc, [re, to]) => acc.replace(re, to), text);
}
