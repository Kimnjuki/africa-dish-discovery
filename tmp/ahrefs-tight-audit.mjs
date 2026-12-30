import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

function readCsv(path) {
  const buf = readFileSync(path);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString("utf16le");
  const utf8 = buf.toString("utf8");
  if (utf8.includes("\u0000")) return buf.toString("utf16le");
  return utf8;
}
function parseTsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === "\t") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows.shift() || [];
  return rows.filter((r) => r.some((c) => c)).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] || ""])));
}

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows: recipes } = await client.query(`
  select slug, status, noindex, country
  from recipes where slug is not null
`);
await client.end();
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const published = new Set(
  recipes.filter((r) => r.status === "published" && r.noindex !== true).map((r) => r.slug)
);

const exactPublishedRedirects = [];
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (!from.startsWith("/recipe/")) continue;
  const slug = from.slice(8);
  if (slug.endsWith("/")) continue;
  if (published.has(slug)) exactPublishedRedirects.push({ slug, to, country: bySlug.get(slug)?.country });
}
console.log("EXACT published slugs redirected", exactPublishedRedirects.length);
for (const r of exactPublishedRedirects) console.log(`${r.slug} -> ${r.to} (${r.country})`);

const downloads = "C:/Users/Administrator/Downloads";
const orphans = parseTsv(readCsv(resolve(downloads, "ladhaquest_19-dec-2026_orphan-page-(has-no-in_2026-12-19_02-45-44.csv")));
const kinds = {};
for (const r of orphans) {
  const u = new URL(r.URL);
  const kind = u.pathname.split("/").filter(Boolean)[0] || "home";
  kinds[kind] = (kinds[kind] || 0) + 1;
}
console.log("orphan kinds", kinds);

const links3 = parseTsv(readCsv(resolve(downloads, "ladhaquest_19-dec-2026_3xx-redirect_2026-12-19_02-47-52.csv")));
const sources = {};
const targets = {};
for (const r of links3) {
  sources[r["Source URL"]] = (sources[r["Source URL"]] || 0) + 1;
  const t = r["Target URL"];
  targets[t] = (targets[t] || 0) + 1;
}
console.log("3xx link sources", Object.keys(sources).length);
console.log(Object.entries(sources).sort((a, b) => b[1] - a[1]).slice(0, 20));
console.log("unique 3xx targets", Object.keys(targets).length);

const redirs = parseTsv(readCsv(resolve(downloads, "ladhaquest_19-dec-2026_3xx-redirect_2026-12-19_02-47-26.csv")));
const chains = redirs.filter((r) => String(r["Redirect chain URLs"] || "").includes(" "));
console.log("redirect chains with spaces", chains.length);
const httpish = redirs.filter((r) => /http:\/\/|https:\/\/ladhaquest\.com/.test(r.URL));
console.log("http/apex 3xx", httpish.map((r) => r.URL + " => " + r["Redirect chain URLs"]));

const brokenPages = parseTsv(readCsv(resolve(downloads, "ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-42-27.csv")));
console.log("broken link pages", brokenPages.map((r) => r.URL));
