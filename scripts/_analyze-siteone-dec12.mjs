/**
 * Summarize SiteOne crawler JSON for LadhaQuest.
 * Usage: node scripts/_analyze-siteone-dec12.mjs [path-to-json]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const input =
  process.argv[2] ||
  "c:/Users/Administrator/Desktop/SiteOne-Crawler/output.www.ladhaquest.com.20261212-210837.json";

console.log("Loading", input);
const data = JSON.parse(readFileSync(input, "utf8"));
const results = data.results || [];
const analysis = data.analysis || data.analyzerResults || data.extra || null;

const topKeys = Object.keys(data);
console.log("top keys:", topKeys.join(", "));

const byStatus = {};
const byType = {};
const extrasCount = {};
const non200 = [];
const redirects = [];
const softish = [];

for (const r of results) {
  const s = String(r.status || r.httpStatus || "?");
  byStatus[s] = (byStatus[s] || 0) + 1;
  const t = String(r.type ?? "?");
  byType[t] = (byType[t] || 0) + 1;
  for (const e of r.extras || []) {
    const name = typeof e === "string" ? e : e?.name || JSON.stringify(e);
    extrasCount[name] = (extrasCount[name] || 0) + 1;
  }
  if (s !== "200" && s !== "304") {
    non200.push({
      url: r.url,
      status: s,
      size: r.size,
      extras: r.extras,
    });
  }
  if (["301", "302", "307", "308"].includes(s)) {
    redirects.push({ url: r.url, status: s, extras: r.extras });
  }
}

function pathOf(u) {
  try {
    return new URL(u).pathname;
  } catch {
    return u;
  }
}

const html = results.filter((r) => String(r.type) === "1" || /html/i.test(String(r.type)));
const errors = non200.filter((r) => /^[45]/.test(String(r.status)));
const notFound = errors.filter((r) => String(r.status) === "404");
const serverErr = errors.filter((r) => /^5/.test(String(r.status)));
const forbidden = errors.filter((r) => String(r.status) === "403");

function groupPrefix(urls, n = 2) {
  const m = {};
  for (const u of urls) {
    const parts = pathOf(u.url || u)
      .split("/")
      .filter(Boolean);
    const key = "/" + parts.slice(0, n).join("/");
    m[key] = (m[key] || 0) + 1;
  }
  return Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25);
}

// Sample extras payload shapes
const withExtras = results.filter((r) => (r.extras || []).length).slice(0, 5);

const summary = {
  executedAt: data.crawler?.executedAt,
  totalResults: results.length,
  byStatus,
  byType,
  extrasCount,
  errorCount: errors.length,
  notFoundCount: notFound.length,
  serverErrCount: serverErr.length,
  redirectCount: redirects.length,
  notFoundByPrefix: groupPrefix(notFound),
  errorsByPrefix: groupPrefix(errors),
  sample404: notFound.slice(0, 40).map((r) => r.url),
  sample5xx: serverErr.slice(0, 20).map((r) => ({ url: r.url, status: r.status })),
  sampleRedirects: redirects.slice(0, 30).map((r) => r.url),
  sampleExtras: withExtras.map((r) => ({ url: r.url, extras: r.extras })),
  analysisKeys: analysis ? Object.keys(analysis) : null,
};

mkdirSync(resolve(root, "tmp"), { recursive: true });
const out = resolve(root, "tmp/siteone-dec12-analysis.json");
writeFileSync(out, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log("Wrote", out);
