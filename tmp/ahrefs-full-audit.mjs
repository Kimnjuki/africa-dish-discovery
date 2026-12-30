import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import {
  canonicalRecipeSlug,
  asciiFoldSlug,
  RECIPE_ALIAS_PAIRS,
  NON_ASCII_ALIAS_PAIRS,
} from "../src/lib/recipeSlugAliases.mjs";

function readCsv(path) {
  const buf = readFileSync(path);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString("utf16le");
  if (buf[0] === 0xfe && buf[1] === 0xff) return buf.swap16().toString("utf16le");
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
  return rows
    .filter((r) => r.some((c) => c))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] || ""])));
}

const downloads = "C:/Users/Administrator/Downloads";
const files = readdirSync(downloads).filter(
  (f) => f.startsWith("ladhaquest_19-dec-2026_") && f.endsWith(".csv")
);
console.log("CSV files", files.length);
for (const f of files) {
  const rows = parseTsv(readCsv(resolve(downloads, f)));
  console.log(`\n== ${f} rows=${rows.length}`);
  if (rows[0]) console.log("cols", Object.keys(rows[0]).join(" | "));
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
  from recipes
  where slug is not null
    and (is_african = true or continent = 'Africa')
`);
await client.end();

const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publishedSlugs = new Set(published.map((r) => r.slug));
const publishedCanon = new Set(published.map((r) => canonicalRecipeSlug(r.slug)));
console.log("\nDB african", recipes.length, "published", published.length);

const softRecipe = SOFT404_PATH_REDIRECTS.filter(([from]) => from.startsWith("/recipe/"));
const publishedButRedirected = [];
const trailingSlashWinners = [];
for (const [from, to] of softRecipe) {
  const slug = from.slice("/recipe/".length);
  const bare = slug.replace(/\/$/, "");
  if (slug.endsWith("/") && to === `/recipe/${bare}`) {
    trailingSlashWinners.push(bare);
    continue;
  }
  if (publishedSlugs.has(bare) || publishedCanon.has(bare) || publishedCanon.has(canonicalRecipeSlug(bare))) {
    publishedButRedirected.push({ from, to, status: "published-or-canon" });
  }
}
console.log("trailing-slash self redirects", trailingSlashWinners);
console.log("published recipes with soft404 /recipe redirects", publishedButRedirected.length);
console.log(publishedButRedirected);

const cross = SOFT404_PATH_REDIRECTS.filter(([from, to]) => {
  if (!from.startsWith("/recipe/")) return false;
  const src = from.slice(8).replace(/\/$/, "");
  if (!to.startsWith("/recipe/")) return false;
  const dest = to.slice(8);
  const srcCountry = src.split("-").slice(-3).join("-");
  return dest !== src && !dest.includes(src.split("-").pop());
});
console.log("possible cross-country recipe redirects", cross.length);

const mina = recipes.filter((r) => r.slug.endsWith("-egypt-mina"));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([l]) => l));
const minaUnmapped = mina.filter((r) => !aliasLosers.has(r.slug));
console.log("egypt-mina", mina.length, "unmapped", minaUnmapped.length, minaUnmapped.map((r) => `${r.slug}:${r.status}`));

const nonAsciiPublished = published.filter((r) => r.slug !== asciiFoldSlug(r.slug));
const pairLosers = new Set(NON_ASCII_ALIAS_PAIRS.map(([l]) => l));
const missingAsciiPairs = nonAsciiPublished.filter((r) => !pairLosers.has(r.slug));
console.log("published non-ascii", nonAsciiPublished.length, "missing alias pairs", missingAsciiPairs.map((r) => r.slug));

const aiFiles = files.filter((f) => f.includes("inconsistent-ai"));
for (const f of aiFiles) {
  const rows = parseTsv(readCsv(resolve(downloads, f)));
  const combos = new Map();
  for (const r of rows) {
    const key = [
      r["Allowed AI search bots"],
      r["Blocked AI search bots"],
      r["Allowed AI training bots"],
      r["Blocked AI training bots"],
      r["HTTP status code"],
      r["Is indexable page"],
    ].join(" || ");
    combos.set(key, (combos.get(key) || 0) + 1);
  }
  console.log(`\nAI combos in ${f}: ${combos.size}`);
  for (const [k, n] of [...combos.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
    console.log("--- count", n);
    console.log(k.slice(0, 1200));
  }
}
