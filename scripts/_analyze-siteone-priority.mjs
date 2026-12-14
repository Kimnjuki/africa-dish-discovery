import { readFileSync, writeFileSync } from "node:fs";

const input =
  process.argv[2] ||
  "c:/Users/Administrator/Desktop/SiteOne-Crawler/output.www.ladhaquest.com.20261212-210837.json";
const data = JSON.parse(readFileSync(input, "utf8"));
const tables = data.tables;

const status400 = (data.results || [])
  .filter((r) => String(r.status) === "400")
  .map((r) => ({ url: r.url, size: r.size, type: r.type }));

const dupTitles = (tables["non-unique-titles"]?.rows || []).slice(0, 25);
const dupDescs = (tables["non-unique-descriptions"]?.rows || []).slice(0, 15);
const best = tables["best-practices"]?.rows || [];
const a11y = tables.accessibility?.rows || [];
const headings = tables["seo-headings"]?.rows || [];
const og = tables["open-graph"]?.rows || [];
const slow = (tables["slowest-urls"]?.rows || []).slice(0, 12);
const redirects = (tables.redirects?.rows || []).map((r) => ({
  from: r.url,
  to: r.extras?.Location || r.targetUrl,
  status: r.statusCode,
}));

// Short descriptions from seo rows
const shortDesc = (tables.seo?.rows || [])
  .map((r) => ({
    path: r.urlPathAndQuery,
    title: r.title,
    desc: r.description,
    len: (r.description || "").length,
  }))
  .filter((r) => r.len > 0 && r.len < 50)
  .sort((a, b) => a.len - b.len)
  .slice(0, 40);

const longTitle = (tables.seo?.rows || [])
  .map((r) => ({ path: r.urlPathAndQuery, title: r.title, len: (r.title || "").length }))
  .filter((r) => r.len > 60)
  .sort((a, b) => b.len - a.len)
  .slice(0, 25);

const noindex = (tables.seo?.rows || []).filter(
  (r) => r.robotsIndex === 0 || r.robotsIndex === false
);

const out = {
  notice: data.notice,
  totals: {
    crawled: data.results?.length,
    htmlSeoRows: tables.seo?.rows?.length,
    status400: status400.length,
    status404: tables["404"]?.rows?.length,
    redirects: redirects.length,
    dupTitleGroups: dupTitles.length,
    shortDesc: shortDesc.length,
    longTitle: longTitle.length,
    bestPracticeFindings: best.length,
    a11yFindings: a11y.length,
    noindex: noindex.length,
  },
  status400,
  redirects,
  dupTitles,
  dupDescs,
  shortDesc,
  longTitle,
  bestPracticesSample: best.slice(0, 30),
  a11ySample: a11y.slice(0, 30),
  headingIssues: headings.filter((r) => {
    const s = JSON.stringify(r).toLowerCase();
    return /missing|skip|multiple h1|error|warn/.test(s);
  }).slice(0, 20),
  ogMissing: og
    .filter((r) => !r.ogImage || !r.ogTitle)
    .slice(0, 20)
    .map((r) => ({ path: r.urlPathAndQuery || r.url, ogImage: r.ogImage, ogTitle: r.ogTitle })),
  slowest: slow.map((r) => ({
    url: r.url,
    time: r.requestTimeFormatted || r.requestTime,
  })),
  noindexSample: noindex.slice(0, 20).map((r) => r.urlPathAndQuery),
};

writeFileSync("tmp/siteone-dec12-priority.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
