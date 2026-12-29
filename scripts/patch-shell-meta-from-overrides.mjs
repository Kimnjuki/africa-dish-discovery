/**
 * Patch public/dist recipe SEO shells' title + meta description from RECIPE_SEO_OVERRIDES.
 * Crawlers read shells; SPA also uses overrides at runtime.
 *
 * node scripts/patch-shell-meta-from-overrides.mjs
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import { completeRecipeDescription, recipeFactsFromShell } from "../src/lib/seoDescription.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function patchHtml(html, title, description) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  let out = html;

  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${t}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${d}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${t}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${d}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${t}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${d}" />`
  );

  // JSON-LD Recipe description only. Recipe.name must stay the dish name, not the SERP title.
  const h1 = (out.match(/<article[^>]*>\s*<h1>([^<]*)<\/h1>/i) || [])[1];
  if (h1) {
    const dish = h1.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    out = out.replace(
      /("@type"\s*:\s*"Recipe"\s*,\s*"name"\s*:\s*)("(?:\\.|[^"\\])*")/,
      (match, prefix, quoted) => (JSON.parse(quoted) === title ? `${prefix}${JSON.stringify(dish)}` : match)
    );
  }
  out = out.replace(
    /("description"\s*:\s*")(?:\\.|[^"\\])*(")/,
    `$1${JSON.stringify(description).slice(1, -1)}$2`
  );
  out = out.replace(
    /(<article[^>]*>\s*<h1>[^<]*<\/h1>\s*<p>)[^<]*(<\/p>)/i,
    `$1${d}$2`
  );

  return out;
}

let updated = 0;
let missing = 0;

for (const [slug, seo] of Object.entries(RECIPE_SEO_OVERRIDES)) {
  if (!seo?.title || !seo?.description) continue;
  for (const base of ["public", "dist"]) {
    const file = join(root, base, "recipe", slug, "index.html");
    if (!existsSync(file)) {
      if (base === "public") missing += 1;
      continue;
    }
    const before = readFileSync(file, "utf8");
    const description = completeRecipeDescription({
      text: seo.description,
      facts: recipeFactsFromShell(before),
      name: (before.match(/<article[^>]*>\s*<h1>([^<]*)<\/h1>/i) || [])[1],
      country: (before.match(/<strong>Country:<\/strong>\s*([^<·]+)/i) || [])[1],
      curated: true,
    });
    const after = patchHtml(before, seo.title, description);
    if (after !== before) {
      let lastErr;
      for (let i = 0; i < 8; i++) {
        try {
          writeFileSync(file, after);
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 80 * (i + 1));
        }
      }
      if (lastErr) throw lastErr;
      updated += 1;
    }
  }
}

console.log(`Patched ${updated} shell files (${missing} override slugs lack public shells)`);
