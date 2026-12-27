/**
 * Leftover /dish/* HTML must one-hop to a live canonical URL.
 * Unmapped dish shells were still 200 and could link to 301/404 recipes.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";
import { INDEXABLE_AFRICAN_COUNTRY_SLUGS } from "../src/lib/countryCanonical.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";
const countrySlugs = [...INDEXABLE_AFRICAN_COUNTRY_SLUGS].sort((a, b) => b.length - a.length);

function dishRedirectHtml(targetPath) {
  const path = canonicalizeInternalHref(targetPath.startsWith("/") ? targetPath : `/recipe/${targetPath}`) || targetPath;
  const target = `${site}${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0;url=${path}" />
  <title>Redirecting…</title>
  <script>location.replace(${JSON.stringify(path)});</script>
</head>
<body>
  <p>This dish is published as a recipe. <a href="${path}">Continue</a>.</p>
</body>
</html>`;
}

function targetFromHtml(html) {
  const href = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1]
    || html.match(/href="([^"]+)"/i)?.[1]
    || html.match(/url=([^"'\s>]+)/i)?.[1]
    || "";
  if (!href) return "";
  if (href.startsWith("https://www.ladhaquest.com")) return href.slice("https://www.ladhaquest.com".length) || "/";
  return href.startsWith("/") ? href : `/${href}`;
}

function recipeShellExists(target) {
  if (!target.startsWith("/recipe/")) return false;
  const slug = target.slice("/recipe/".length);
  return existsSync(resolve(root, "public/recipe", slug, "index.html"));
}

function countryFallback(dishSlug) {
  for (const country of countrySlugs) {
    if (dishSlug === country || dishSlug.endsWith(`-${country}`)) return `/country/${country}`;
  }
  return "";
}

function resolveTarget(dishSlug, html) {
  const raw = targetFromHtml(html) || `/recipe/${dishSlug}`;
  let target = canonicalizeInternalHref(raw) || raw;
  if (target.startsWith("https://www.ladhaquest.com")) {
    target = target.slice("https://www.ladhaquest.com".length) || "/";
  }
  if (recipeShellExists(target) || target.startsWith("/country/")) return target;
  const fallback = countryFallback(dishSlug);
  if (fallback) return fallback;
  return "";
}

const pairs = [];
let rewritten = 0;
let removed = 0;
for (const base of ["public", "dist"]) {
  const dishRoot = resolve(root, base, "dish");
  if (!existsSync(dishRoot)) continue;
  for (const slug of readdirSync(dishRoot)) {
    const dir = resolve(dishRoot, slug);
    const file = resolve(dir, "index.html");
    if (!existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const target = resolveTarget(slug, html);
    if (!target) {
      rmSync(dir, { recursive: true, force: true });
      removed += 1;
      continue;
    }
    let lastErr;
    for (let i = 0; i < 8; i++) {
      try {
        writeFileSync(file, dishRedirectHtml(target));
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 80 * (i + 1));
      }
    }
    if (lastErr) throw lastErr;
    rewritten += 1;
    if (base === "public") pairs.push([`/dish/${slug}`, target]);
  }
}

const nginxPath = resolve(root, "nginx.conf");
if (existsSync(nginxPath) && pairs.length) {
  let conf = readFileSync(nginxPath, "utf8");
  const start = "# BEGIN_AUTO_DISH_RECIPE_REDIRECTS";
  const end = "# END_AUTO_DISH_RECIPE_REDIRECTS";
  const i = conf.indexOf(start);
  const j = conf.indexOf(end);
  if (i >= 0 && j > i) {
    const existing = new Map();
    for (const line of conf.slice(i, j).split(/\r?\n/)) {
      const m = line.match(/^\s+(\/\S+)\s+(\/\S+);/);
      if (m) existing.set(m[1], m[2]);
    }
    for (const [from, to] of pairs) {
      existing.set(from, to);
      existing.set(from.replace(/^\/dish\//, "/story/"), to);
    }
    const lines = [...existing.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([fromPath, recipePath]) => `    ${fromPath}    ${recipePath};`)
      .join("\n");
    const block = `${start}
# Use decoded $uri (not $request_uri) so UTF-8 dish/story slugs match map keys.
# /story/{slug} mirrors /dish/{slug} → one-hop 301 to /recipe/*.
map $uri $lq_dish_path {
    ~^(?<path>.+)/$  $path;
    default          $uri;
}
map $lq_dish_path $lq_dish_recipe_redirect {
    default "";
${lines}
}
${end}`;
    conf = conf.slice(0, i) + block + conf.slice(j + end.length);
    writeFileSync(nginxPath, conf);
  }
}

console.log(JSON.stringify({ rewritten, removed, mapped: pairs.length }, null, 2));
