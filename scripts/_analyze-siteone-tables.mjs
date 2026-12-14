/**
 * Deep-dive SiteOne tables (SEO, a11y, best practices, 404/redirect lists).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const input =
  process.argv[2] ||
  "c:/Users/Administrator/Desktop/SiteOne-Crawler/output.www.ladhaquest.com.20261212-210837.json";

const data = JSON.parse(readFileSync(input, "utf8"));
const tables = data.tables || {};
console.log("table keys:", Object.keys(tables));

const out = {
  tableTitles: {},
  status400: [],
  status404: [],
  redirects: [],
  seoIssues: [],
  duplicateTitles: [],
  duplicateDescriptions: [],
  a11y: {},
  bestPractice: {},
  slowest: [],
};

for (const [key, table] of Object.entries(tables)) {
  out.tableTitles[key] = table.title || table.aplCode || key;
}

// Status buckets often live under tables['400'], tables['404'], etc.
for (const code of ["400", "404", "301", "302", "redirected", "Redirected URLs"]) {
  const t = tables[code] || Object.values(tables).find((x) => x?.aplCode === code || x?.title === code);
  if (!t) continue;
  const rows = t.rows || [];
  console.log(code, "rows", rows.length, "cols", Object.keys(t.columns || {}).slice(0, 8));
}

function rowsOf(pred) {
  for (const t of Object.values(tables)) {
    if (pred(t)) return t.rows || [];
  }
  return [];
}

const t400 = tables["400"];
const t404 = tables["404"];
const tRedir = tables.redirected || tables["301"];

if (t400) {
  out.status400 = (t400.rows || []).map((r) => ({
    url: r.url || r.u || r[0],
    status: r.status,
    size: r.size,
    raw: r,
  }));
}
if (t404) {
  out.status404 = (t404.rows || []).map((r) => r.url || r.u || r);
}
if (tRedir) {
  out.redirects = (tRedir.rows || []).slice(0, 50).map((r) => r.url || r);
}

// SEO table rows
const seo = tables.seo;
if (seo?.rows) {
  const issues = [];
  const titleMap = new Map();
  const descMap = new Map();
  for (const row of seo.rows) {
    const url = row.url;
    const title = row.title?.value ?? row.title;
    const desc = row.description?.value ?? row.description ?? row.metaDescription;
    const titleLen = row.titleLength ?? row.title?.length ?? (title ? String(title).length : 0);
    const descLen =
      row.descriptionLength ?? row.metaDescriptionLength ?? (desc ? String(desc).length : 0);
    const og = row.ogImage || row.openGraphImage;
    const canonical = row.canonical;
    const h1 = row.h1;

    const flags = [];
    if (!title) flags.push("missing-title");
    if (titleLen > 60) flags.push(`title-long:${titleLen}`);
    if (titleLen && titleLen < 30) flags.push(`title-short:${titleLen}`);
    if (!desc) flags.push("missing-description");
    if (descLen > 160) flags.push(`desc-long:${descLen}`);
    if (descLen && descLen < 70) flags.push(`desc-short:${descLen}`);
    if (!canonical) flags.push("missing-canonical");
    if (!h1) flags.push("missing-h1");
    if (!og) flags.push("missing-og-image");

    if (flags.length) issues.push({ url, flags, title, descLen, titleLen });

    if (title) {
      const list = titleMap.get(title) || [];
      list.push(url);
      titleMap.set(title, list);
    }
    if (desc) {
      const d = String(desc);
      const list = descMap.get(d) || [];
      list.push(url);
      descMap.set(d, list);
    }
  }
  out.seoIssues = issues.slice(0, 80);
  out.seoIssueCount = issues.length;
  out.seoRowCount = seo.rows.length;
  out.duplicateTitles = [...titleMap.entries()]
    .filter(([, urls]) => urls.length > 1)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 30)
    .map(([title, urls]) => ({ title, count: urls.length, urls: urls.slice(0, 5) }));
  out.duplicateDescriptions = [...descMap.entries()]
    .filter(([, urls]) => urls.length > 1)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 20)
    .map(([desc, urls]) => ({
      desc: String(desc).slice(0, 100),
      count: urls.length,
      urls: urls.slice(0, 4),
    }));
}

// Best practice / a11y tables — collect row counts and sample messages
for (const [key, table] of Object.entries(tables)) {
  const title = String(table.title || key);
  if (/accessib|aria|alt|label|lang|role/i.test(title + key)) {
    out.a11y[key] = {
      title: table.title,
      rows: (table.rows || []).length,
      sample: (table.rows || []).slice(0, 5),
    };
  }
  if (/best|heading|dom|webp|brotli|duplicate|title unique|meta/i.test(title + key)) {
    out.bestPractice[key] = {
      title: table.title,
      rows: (table.rows || []).length,
      sample: (table.rows || []).slice(0, 5),
    };
  }
}

const slow = tables.slowest || tables["TOP slowest URLs"];
if (slow?.rows) {
  out.slowest = slow.rows.slice(0, 15).map((r) => ({
    url: r.url,
    time: r.elapsedTime || r.time || r.loadTime,
  }));
}

// Also scrape non-200 from results for 400 detail
out.fromResults = {
  status400: (data.results || [])
    .filter((r) => String(r.status) === "400")
    .map((r) => r.url),
  status404: (data.results || [])
    .filter((r) => String(r.status) === "404")
    .map((r) => r.url),
};

writeFileSync(
  resolve("tmp/siteone-dec12-tables.json"),
  JSON.stringify(out, null, 2)
);
console.log(JSON.stringify(out, null, 2).slice(0, 12000));
console.log("\n... wrote tmp/siteone-dec12-tables.json");
