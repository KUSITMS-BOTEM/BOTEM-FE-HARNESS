// 세션 로그 md 렌더 직전 민감정보 마스킹 — 업로드 전 마지막 방어선
//
// 새 패턴은 이 배열에만 추가한다. [정규식, 치환값] 쌍이며 위에서부터 순서대로 적용된다.
// (토큰 형태를 먼저 지워야 `GITHUB_TOKEN=ghp_...`에서 키=값 규칙이 이미 마스킹된 값만 본다)
export const MASK_RULES = [
  [/ghp_[A-Za-z0-9]{20,}/g, '***'],
  [/github_pat_[A-Za-z0-9_]{20,}/g, '***'],
  [/gsk_[A-Za-z0-9]{20,}/g, '***'],
  [/sk-[A-Za-z0-9_-]{20,}/g, '***'],
  [/Bearer\s+\S+/gi, 'Bearer ***'],
  // 접두어 선택(API_KEY / GITHUB_TOKEN / password 등), 대소문자 무시. 키 이름은 남기고 값만 가린다
  [/\b((?:[A-Z0-9_]*_)?(?:API_?KEY|KEY|TOKEN|SECRET|PASSWORD))\s*[=:]\s*\S+/gi, '$1=***'],
  // https://user:pass@host
  [/:\/\/[^/\s:@]+:[^/\s@]+@/g, '://***@'],
];

export function mask(text) {
  if (typeof text !== 'string') return text;
  return MASK_RULES.reduce((acc, [re, to]) => acc.replace(re, to), text);
}
