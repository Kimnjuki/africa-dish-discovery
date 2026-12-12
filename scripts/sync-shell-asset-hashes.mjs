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
import { join, resolve, dirname } from "node:path";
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
    else if (name === "index.html") out.push(p);
  }
  return out;
}

const roots = [
  resolve(root, "public", "recipe"),
  resolve(root, "public", "dish"),
  resolve(root, "public", "country"),
  resolve(root, "public", "story"),
  resolve(root, "public", "guides"),
  resolve(root, "public", "pantry"),
  resolve(root, "public", "blog"),
  resolve(root, "dist", "recipe"),
  resolve(root, "dist", "dish"),
  resolve(root, "dist", "country"),
  resolve(root, "dist", "story"),
  resolve(root, "dist", "guides"),
  resolve(root, "dist", "pantry"),
  resolve(root, "dist", "blog"),
];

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

  if (html !== before) {
    writeFileSync(file, html);
    changed += 1;
  }
}

console.log(
  `sync-shell-asset-hashes: updated ${changed}/${files.length} shells → ${primaryJs || "?"} / ${primaryCss || "?"}`
);
