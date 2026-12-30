/**
 * Rewrite Recipe JSON-LD + og:image in public/recipe shells so image URLs
 * are crawlable and indexable: same-origin /media/ proxies for Wikimedia
 * (Googlebot 403) and Supabase (`X-Robots-Tag: none`), plus og-image
 * fallback for publisher 403/460 hosts.
 *
 *   node scripts/patch-recipe-schema-images.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  recipeSchemaImageList,
  toAbsoluteImageUrl,
} from "../src/lib/recipeSchemaImages.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const recipeRoot = resolve(root, "public/recipe");

let patched = 0;
let skipped = 0;

for (const d of readdirSync(recipeRoot, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  const path = resolve(recipeRoot, d.name, "index.html");
  let html = readFileSync(path, "utf8");
  const before = html;

  html = html.replace(
    /<script type="application\/ld\+json"([^>]*)>([\s\S]*?)<\/script>/gi,
    (full, attrs, body) => {
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return full;
      }
      const nodes = Array.isArray(data) ? data : [data];
      let changed = false;
      for (const node of nodes) {
        if (!node || typeof node !== "object") continue;
        const t = node["@type"];
        const isRecipe =
          t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
        if (!isRecipe) continue;

        const first =
          Array.isArray(node.image) && node.image.length
            ? node.image[0]
            : typeof node.image === "string"
              ? node.image
              : null;
        const nextImages = recipeSchemaImageList(first);
        if (nextImages.length) node.image = nextImages;
        else delete node.image;

        if (Array.isArray(node.recipeInstructions)) {
          for (const step of node.recipeInstructions) {
            if (!step || typeof step !== "object") continue;
            if ("image" in step) {
              const [stepImage] = recipeSchemaImageList(step.image);
              if (stepImage) step.image = stepImage;
              else delete step.image;
            }
          }
        }
        changed = true;
      }
      if (!changed) return full;
      return `<script type="application/ld+json"${attrs}>${JSON.stringify(
        Array.isArray(data) ? nodes : nodes[0]
      )}</script>`;
    }
  );

  // Keep OG image fetchable too (same blocked hosts / render transforms).
  html = html.replace(
    /(<meta property="og:image" content=")([^"]+)(")/gi,
    (_m, a, url, c) => `${a}${escapeHtmlAttr(toAbsoluteImageUrl(decodeHtmlAttr(url)))}${c}`
  );
  html = html.replace(
    /(<meta name="twitter:image" content=")([^"]+)(")/gi,
    (_m, a, url, c) => `${a}${escapeHtmlAttr(toAbsoluteImageUrl(decodeHtmlAttr(url)))}${c}`
  );

  if (html !== before) {
    writeFileWithRetry(path, html);
    patched += 1;
  } else {
    skipped += 1;
  }
}

function writeFileWithRetry(path, contents, attempts = 6) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      writeFileSync(path, contents);
      return;
    } catch (err) {
      lastErr = err;
      const waitMs = 50 * (i + 1);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitMs);
    }
  }
  throw lastErr;
}

function decodeHtmlAttr(s) {
  return String(s)
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function escapeHtmlAttr(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

const sitemapPath = resolve(root, "public/sitemap-recipes.xml");
let sitemapPatched = 0;
try {
  const xml = readFileSync(sitemapPath, "utf8");
  const nextXml = xml.replace(/<image:loc>([^<]+)<\/image:loc>/g, (full, loc) => {
    const decoded = decodeHtmlAttr(loc);
    const rewritten = toAbsoluteImageUrl(decoded);
    if (rewritten === decoded) return full;
    sitemapPatched += 1;
    return `<image:loc>${escapeHtmlAttr(rewritten)}</image:loc>`;
  });
  if (nextXml !== xml) writeFileSync(sitemapPath, nextXml);
} catch {
  /* sitemap may be generated later */
}

console.log(
  `Patched ${patched} recipe shells (${skipped} unchanged); sitemap images rewritten: ${sitemapPatched}`
);
