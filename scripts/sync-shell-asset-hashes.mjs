/**
 * After vite build (+ optional prerender), rewrite hashed /assets/* refs in
 * SEO shells under public/ and dist/ so seo-root never points at deleted bundles.
 *
 * Root cause: recipe/country/dish shells are copied from public/ into nginx
 * seo-root, while homepage/assets come from dist/. If prerender skips, shells
 * keep an old index-XXXX.js and the SPA 404s (SiteOne Dec 12 crawl).
 *
 * Usage: node scripts/sync-shell-asset-hashes.mjs
 */
import {
  existsSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distIndex = resolve(root, "dist", "index.html");

if (!existsSync(distIndex)) {
  console.warn("sync-shell-asset-hashes: dist/index.html missing — skip");
  process.exit(0);
}

const template = readFileSync(distIndex, "utf8");
const scriptSrcs = [...template.matchAll(/<script[^>]+src="(\/assets\/[^"]+)"/g)].map(
  (m) => m[1]
);
const modulePreloads = [
  ...template.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="(\/assets\/[^"]+)"/g),
].map((m) => m[1]);
const stylesheets = [
  ...template.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/assets\/[^"]+\.css)"/g),
].map((m) => m[1]);

if (!scriptSrcs.length) {
  console.warn("sync-shell-asset-hashes: no /assets script tags in dist/index.html");
  process.exit(0);
}

const primaryJs = scriptSrcs.find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
const primaryCss = stylesheets.find((s) => /\/assets\/index-[^/]+\.css$/.test(s));

function walkHtmlFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkHtmlFiles(p, out);
    else if (name === "index.html" || name === "404.html") out.push(p);
  }
  return out;
}

/**
 * Preload tags for the page chunk a shell opens with, plus the chunks it imports.
 * Without them the browser only discovers that code after running the main bundle.
 */
const assetsDir = resolve(root, "dist", "assets");
const assetNames = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const ROUTE_PRELOAD_RE = /\s*<link rel="modulepreload" data-lq-route[^>]*>/g;

function routePreloads(page) {
  const alreadyLoaded = new Set([...scriptSrcs, ...modulePreloads].map((s) => s.split("/").pop()));
  const isPage = (name) => name.startsWith(`${page}-`) && name.endsWith(".js");
  // Two chunks can share a prefix (index-*.js, Index-*.js on case-insensitive disks): take the one main imports.
  const main = primaryJs ? readFileSync(join(assetsDir, primaryJs.split("/").pop()), "utf8") : "";
  const entry = assetNames.find((name) => isPage(name) && main.includes(name));
  if (!entry) return "";
  const found = new Set([entry]);
  for (const name of found) {
    const code = readFileSync(join(assetsDir, name), "utf8");
    for (const [, dep] of code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) {
      if (!alreadyLoaded.has(dep)) found.add(dep);
    }
  }
  return [...found]
    .map((name) => `\n    <link rel="modulepreload" data-lq-route crossorigin href="/assets/${name}">`)
    .join("");
}
const recipePreloads = routePreloads("RecipeDetail");
const homePreloads = routePreloads("Index");
if (!recipePreloads || !homePreloads) {
  console.warn("sync-shell-asset-hashes: page chunk not found — shells ship without route preloads");
}

const roots = [resolve(root, "public"), resolve(root, "dist")];

const files = roots.flatMap((d) => walkHtmlFiles(d));
let changed = 0;

for (const file of files) {
  let html = readFileSync(file, "utf8");
  const before = html;

  if (primaryJs) {
    html = html.replace(/\/assets\/index-[A-Za-z0-9_-]+\.js/g, primaryJs);
  }
  if (primaryCss) {
    html = html.replace(/\/assets\/index-[A-Za-z0-9_-]+\.css/g, primaryCss);
  }

  for (const href of modulePreloads) {
    const m = href.match(/\/assets\/(vendor-[a-z]+)-[^/]+\.js$/);
    if (!m) continue;
    const re = new RegExp(`/assets/${m[1]}-[A-Za-z0-9_-]+\\.js`, "g");
    html = html.replace(re, href);
  }

  const rel = relative(roots.find((r) => file.startsWith(r)), file).replace(/\\/g, "/");
  const preloads = rel === "index.html" ? homePreloads : rel.startsWith("recipe/") ? recipePreloads : "";
  html = html.replace(ROUTE_PRELOAD_RE, "");
  if (preloads) html = html.replace(/<\/head>/i, () => `${preloads.trimStart()}\n  </head>`);

  if (html !== before) {
    writeFileSync(file, html);
    changed += 1;
  }
}

console.log(
  `sync-shell-asset-hashes: updated ${changed}/${files.length} shells → ${primaryJs || "?"} / ${primaryCss || "?"}`
);
