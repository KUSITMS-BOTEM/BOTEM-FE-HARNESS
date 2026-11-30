// lhci collect 결과 폴더(lhr-*.json)를 읽어 실행별 값·중앙값과 병목 단서를 출력한다.
// 사용: node .claude/skills/perf/scripts/summarize.mjs <결과 폴더>
import { readdirSync, readFileSync } from "node:fs";

const dir = process.argv[2];
if (!dir) throw new Error("결과 폴더 경로를 넘겨야 한다");

const reports = readdirSync(dir)
  .filter(file => file.startsWith("lhr-") && file.endsWith(".json"))
  .map(file => JSON.parse(readFileSync(`${dir}/${file}`, "utf8")));
if (reports.length === 0) throw new Error(`${dir}에 lhr-*.json이 없다`);

const ms = (lhr, id) => Math.round(lhr.audits[id]?.numericValue ?? NaN);
const kb = bytes => Math.round(bytes / 1024);
const requests = lhr => lhr.audits["network-requests"]?.details?.items ?? [];

const runs = reports.map(lhr => ({
  url: lhr.finalDisplayedUrl,
  perf: Math.round(lhr.categories.performance.score * 100),
  lcp: ms(lhr, "largest-contentful-paint"),
  tbt: ms(lhr, "total-blocking-time"),
  fcp: ms(lhr, "first-contentful-paint"),
  si: ms(lhr, "speed-index"),
  cls: +(lhr.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3),
  jsKB: kb(
    requests(lhr)
      .filter(request => request.resourceType === "Script")
      .reduce((sum, request) => sum + (request.transferSize ?? 0), 0),
  ),
  unusedJs: lhr.audits["unused-javascript"]?.displayValue ?? "-",
}));

const median = key => {
  const values = runs.map(run => run[key]).sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)];
};

console.log(`url: ${runs[0].url} | Lighthouse ${reports[0].lighthouseVersion} | ${runs.length}회`);
console.log("실행별:");
for (const run of runs) console.log(" ", JSON.stringify(run));
console.log(
  "중앙값:",
  JSON.stringify(
    Object.fromEntries(
      ["perf", "lcp", "tbt", "fcp", "si", "cls", "jsKB"].map(key => [key, median(key)]),
    ),
  ),
);

// 병목 단서는 첫 실행 기준으로만 보여준다(실행마다 거의 같다)
const lhr = reports[0];
const lcpPhases = lhr.audits["lcp-breakdown-insight"]?.details?.items?.[0]?.items ?? [];
const lcpChecklist = lhr.audits["lcp-discovery-insight"]?.details?.items?.[0]?.items ?? {};
console.log(
  "\nLCP 구간:",
  lcpPhases.map(item => `${item.label} ${Math.round(item.duration)}ms`).join(" / ") || "-",
);
console.log(
  "LCP 사진 체크:",
  Object.values(lcpChecklist)
    .map(item => `${item.label}=${item.value}`)
    .join(" / ") || "-",
);
console.log("\n점수 0.9 미만 감사:");
for (const ref of lhr.categories.performance.auditRefs) {
  const audit = lhr.audits[ref.id];
  if (!audit || audit.score === null || audit.score >= 0.9) continue;
  console.log(`  - ${ref.id}: ${audit.title} ${audit.displayValue ?? ""}`);
}
const bootup = lhr.audits["bootup-time"]?.details?.items ?? [];
console.log("\n실행 시간 상위 스크립트:");
for (const item of bootup.slice(0, 5))
  console.log(`  ${Math.round(item.total)}ms (script ${Math.round(item.scripting)}ms) ${item.url}`);
