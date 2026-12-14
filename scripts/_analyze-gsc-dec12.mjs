import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const base =
  "C:/Users/Administrator/Downloads/ladhaquest.com-Performance-on-Search-2026-12-12";

function parse(name) {
  const lines = readFileSync(`${base}/${name}`, "utf8").trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map((l) => {
    const cols = [];
    let cur = "";
    let q = false;
    for (const ch of l) {
      if (ch === '"') {
        q = !q;
        continue;
      }
      if (ch === "," && !q) {
        cols.push(cur);
        cur = "";
        continue;
      }
      cur += ch;
    }
    cols.push(cur);
    const o = {};
    headers.forEach((h, i) => {
      o[h] = cols[i];
    });
    return o;
  });
}

const pages = parse("Pages.csv").map((p) => ({
  url: p["Top pages"],
  clicks: +p.Clicks || 0,
  impressions: +p.Impressions || 0,
  ctr: parseFloat(p.CTR) || 0,
  position: +p.Position || 0,
}));
const queries = parse("Queries.csv").map((q) => ({
  q: q["Top queries"],
  clicks: +q.Clicks || 0,
  impressions: +q.Impressions || 0,
  ctr: parseFloat(q.CTR) || 0,
  position: +q.Position || 0,
}));

function slugFromUrl(url) {
  const m = String(url).match(/\/(recipe|dish|guides|story)\/([^/?#]+)/);
  return m ? { kind: m[1], slug: decodeURIComponent(m[2]) } : null;
}

const zeroClickHigh = pages
  .filter((p) => p.clicks === 0 && p.impressions >= 30)
  .sort((a, b) => b.impressions - a.impressions);

const lowCtrVisible = pages
  .filter((p) => p.impressions >= 25 && p.position <= 15 && p.ctr < 3)
  .sort((a, b) => b.impressions - a.impressions);

const dishPages = pages.filter((p) => /\/dish\//.test(p.url));
const egyptMina = pages.filter((p) => /egypt-mina|-mina\b/.test(p.url) || /egypt-mina/.test(p.url));
const qZero = queries
  .filter((q) => q.clicks === 0 && q.impressions >= 12)
  .sort((a, b) => b.impressions - a.impressions);

const report = {
  window: "Last 7 days ending ~2026-12-10",
  totals: {
    pages: pages.length,
    queries: queries.length,
    pageClicks: pages.reduce((s, p) => s + p.clicks, 0),
    pageImpressions: pages.reduce((s, p) => s + p.impressions, 0),
  },
  zeroClickHighImp: zeroClickHigh.slice(0, 50),
  lowCtrVisible: lowCtrVisible.slice(0, 40),
  dishCannibal: dishPages
    .filter((p) => p.impressions >= 10)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 30),
  egyptMina,
  queryOpportunities: qZero.slice(0, 50),
  overrideCandidates: [
    ...new Set(
      [...zeroClickHigh, ...lowCtrVisible]
        .map((p) => slugFromUrl(p.url))
        .filter((x) => x && x.kind === "recipe")
        .map((x) => x.slug)
    ),
  ].slice(0, 60),
  dishRedirectCandidates: dishPages
    .filter((p) => p.impressions >= 15)
    .map((p) => slugFromUrl(p.url)?.slug)
    .filter(Boolean),
};

mkdirSync("tmp", { recursive: true });
writeFileSync("tmp/gsc-dec12-analysis.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  totals: report.totals,
  zeroClickCount: zeroClickHigh.length,
  lowCtrVisible: lowCtrVisible.length,
  dishHigh: report.dishCannibal.length,
  egyptMina: egyptMina.length,
  overrideCandidates: report.overrideCandidates.length,
  topZero: zeroClickHigh.slice(0, 25).map((p) => `${p.impressions} p${p.position.toFixed(1)} ${p.url}`),
  topQueries: qZero.slice(0, 25).map((q) => `${q.impressions} p${q.position.toFixed(1)} ${q.q}`),
  dishTop: report.dishCannibal.slice(0, 15).map((p) => `${p.impressions} clk${p.clicks} ${p.url}`),
  mina: egyptMina.map((p) => `${p.clicks}/${p.impressions} ${p.url}`),
}, null, 2));
