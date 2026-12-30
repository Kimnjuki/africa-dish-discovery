/** Shared helpers for the read-only SEO worklists. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.ladhaquest.com";

export function redirects() {
  const conf = readFileSync(resolve(root, "nginx.conf"), "utf8");
  return new Map([...conf.matchAll(/^\s+(\/\S+?)\s+((?:\/|https:)\S*?);/gm)].map((m) => [m[1], m[2]]));
}

/** Indexable recipe shells with their Recipe JSON-LD and embedded row. */
export function indexableRecipes() {
  const dir = resolve(root, "public/recipe");
  const moved = redirects();
  const out = [];
  for (const slug of readdirSync(dir)) {
    const file = join(dir, slug, "index.html");
    if (moved.has(`/recipe/${slug}`) || !existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    if (/name="robots" content="noindex/.test(html)) continue;
    let schema = null;
    for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      try { const o = JSON.parse(m[1]); if (o["@type"] === "Recipe") schema = o; } catch { /* reported by seo:audit */ }
    }
    const data = html.match(/<script type="application\/json" id="lq-recipe-data">([\s\S]*?)<\/script>/);
    if (schema && data) out.push({ slug, schema, recipe: JSON.parse(data[1]).recipe, title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "" });
  }
  return out;
}

export const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export const toCsv = (rows) => {
  const cols = Object.keys(rows[0] || {});
  return [cols.map(csvCell).join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";
};

export function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/**
 * Search traffic per path from output/search-traffic.json: { pages: { "/recipe/x": { clicks, impressions } } }.
 * Traffic on a redirected URL counts for its destination.
 */
export function searchTraffic() {
  const file = resolve(root, "output/search-traffic.json");
  const map = new Map();
  if (!existsSync(file)) return map;
  const moved = redirects();
  for (const [path, t] of Object.entries(JSON.parse(readFileSync(file, "utf8")).pages || {})) {
    let p = path;
    for (let i = 0; i < 5 && moved.has(p); i++) p = moved.get(p).replace(SITE, "");
    const cur = map.get(p) || { clicks: 0, impressions: 0 };
    map.set(p, { clicks: cur.clicks + (t.clicks || 0), impressions: cur.impressions + (t.impressions || 0) });
  }
  return map;
}

export const pathOf = (u) => String(u).replace(SITE, "").replace(/[?#].*$/, "");
