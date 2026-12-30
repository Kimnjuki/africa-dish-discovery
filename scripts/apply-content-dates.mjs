/**
 * Updates data/content-dates.json from the finished shells and writes the dates into them:
 * JSON-LD, article:* meta tags, a visible "Updated" line and the data the app reads.
 * Runs after every script that edits shell content.
 *
 *   node scripts/apply-content-dates.mjs [--root=public] [--ledger=file] [--today=YYYY-MM-DD]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTENT_DATES_ID, CONTENT_DATES_URL, formatContentDate, isDatedArticle, isoDay, schemaDates } from "../src/lib/contentDates.mjs";
import { LEDGER_FILE, contentHash, nextEntry, readLedger, sourceDates, writeLedger } from "./lib-content-dates.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const shellRoot = resolve(root, arg("root") || "public");
const ledgerFile = arg("ledger") ? resolve(arg("ledger")) : LEDGER_FILE;
const today = arg("today") || new Date().toISOString().slice(0, 10);
const mirror = arg("root") ? null : resolve(root, "dist");

const DATED_TYPES = new Set(["Recipe", "Article", "BlogPosting", "WebPage", "CollectionPage", "LearningResource"]);

function* shells(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (dir === shellRoot && (e.name === "dish" || e.name === "story")) continue;
      yield* shells(join(dir, e.name));
    } else if (e.name === "index.html") yield join(dir, e.name);
  }
}

function write(file, contents) {
  mkdirSync(dirname(file), { recursive: true });
  for (let i = 0; ; i++) {
    try {
      return writeFileSync(file, contents);
    } catch (err) {
      if (i >= 7) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 80 * (i + 1));
    }
  }
}

function withDates(node, dates) {
  if (!node || !DATED_TYPES.has(node["@type"])) return node;
  const { datePublished, dateModified, ...rest } = node;
  const next = schemaDates(dates);
  // Listing and hub pages show only when they changed.
  if (node["@type"] === "WebPage" || node["@type"] === "CollectionPage") delete next.datePublished;
  return { ...rest, ...next };
}

function stamp(path, html, dates) {
  let out = html
    .replace(/\s*<meta property="article:(?:published|modified)_time"[^>]*>/g, "")
    .replace(new RegExp(`\\s*<script type="application/json" id="${CONTENT_DATES_ID}">[\\s\\S]*?</script>`), "")
    .replace(/\s*<p data-lq-updated>[\s\S]*?<\/p>/g, "")
    .replace(/(<script type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (all, open, body, close) => {
      const o = JSON.parse(body);
      if (!DATED_TYPES.has(o["@type"])) return all;
      return open + JSON.stringify(withDates(o, dates)) + close;
    });
  if (!isDatedArticle(path) || out.includes("data-lq-cultural-note")) return out;
  const head = [
    dates.datePublished && `<meta property="article:published_time" content="${dates.datePublished}" />`,
    dates.dateModified && `<meta property="article:modified_time" content="${dates.dateModified}" />`,
    `<script type="application/json" id="${CONTENT_DATES_ID}">${JSON.stringify({ path, ...schemaDates(dates) })}</script>`,
  ].filter(Boolean).join("\n");
  out = out.replace("</head>", () => `${head}\n</head>`);
  if (!dates.dateModified) return out;
  const line = `<p data-lq-updated>Updated <time datetime="${isoDay(dates.dateModified)}">${formatContentDate(dates.dateModified)}</time></p>`;
  // Below the opening paragraph: other build scripts expect <h1> and <p> together.
  const anchor = path.startsWith("/recipe/")
    ? /<p><strong>Country:<\/strong>[\s\S]*?<\/p>/
    : path.startsWith("/blog/") && out.includes("<p><strong>Published:</strong>")
      ? /<p><strong>Published:<\/strong>[\s\S]*?<\/p>/
      : /<h1>[\s\S]*?<\/h1>\s*<p>[\s\S]*?<\/p>/;
  return out.replace(anchor, (m) => `${m}\n    ${line}`);
}

const ledger = readLedger(ledgerFile);
const changed = [];
let added = 0;
let total = 0;
const client = {};

for (const file of shells(shellRoot)) {
  const path = "/" + relative(shellRoot, file).split(sep).slice(0, -1).join("/");
  const html = readFileSync(file, "utf8");
  if (!html.includes("<main>") || /http-equiv="refresh"/.test(html)) continue;
  if (!path.startsWith("/recipe/") && /name="robots" content="noindex/.test(html)) continue;
  const prev = ledger[path];
  const entry = nextEntry(prev, contentHash(path, html), sourceDates(path, html), today);
  if (!prev) added++;
  else if (prev.hash && prev.hash !== entry.hash) changed.push(path);
  ledger[path] = entry;
  total++;
  if (isDatedArticle(path)) client[path] = [entry.datePublished || "", entry.dateModified || ""];
  const next = stamp(path, html, entry);
  if (next !== html) write(file, next);
  if (mirror) {
    const copy = join(mirror, relative(shellRoot, file));
    if (existsSync(copy)) {
      const before = readFileSync(copy, "utf8");
      const after = stamp(path, before, entry);
      if (after !== before) write(copy, after);
    }
  }
}

writeLedger(ledger, ledgerFile);
const compact = JSON.stringify(Object.fromEntries(Object.keys(client).sort().map((k) => [k, client[k]])));
for (const dir of [shellRoot, mirror]) if (dir && existsSync(dir)) write(join(dir, CONTENT_DATES_URL), compact);

console.log(`apply-content-dates: ${total} pages, ${added} added, ${changed.length} changed`);
for (const p of changed.slice(0, 20)) console.log(`  changed ${p}`);
