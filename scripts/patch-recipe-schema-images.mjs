/**
 * Rewrite Recipe JSON-LD + og:image in public/recipe shells so image URLs
 * are Googlebot-fetchable (no Wikimedia 403, no Supabase /render/image/ 403).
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
        node.image = nextImages;

        if (Array.isArray(node.recipeInstructions)) {
          for (const step of node.recipeInstructions) {
            if (!step || typeof step !== "object") continue;
            if ("image" in step) {
              step.image = toAbsoluteImageUrl(step.image || nextImages[0]);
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
    writeFileSync(path, html);
    patched += 1;
  } else {
    skipped += 1;
  }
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

console.log(`Patched ${patched} recipe shells (${skipped} unchanged)`);
