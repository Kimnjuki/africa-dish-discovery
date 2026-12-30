import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const recipeRoot = resolve("public/recipe");
const hostCounts = new Map();
let recipes = 0;
let missingImage = 0;
const bad = [];

function recipesFromHtml(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const nodes = Array.isArray(data) ? data : data["@graph"] || [data];
      for (const node of nodes) {
        const t = node?.["@type"];
        if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) out.push(node);
      }
    } catch {
      /* ignore */
    }
  }
  return out;
}

for (const d of readdirSync(recipeRoot, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  const html = readFileSync(resolve(recipeRoot, d.name, "index.html"), "utf8");
  const recipe = recipesFromHtml(html)[0];
  if (!recipe) continue;
  recipes += 1;
  const images = Array.isArray(recipe.image) ? recipe.image : recipe.image ? [recipe.image] : [];
  if (!images.length) {
    missingImage += 1;
    bad.push({ slug: d.name, reason: "missing-image" });
    continue;
  }
  const first = String(images[0]);
  let host = "invalid";
  try {
    host = new URL(first).hostname;
  } catch {
    host = "invalid";
  }
  hostCounts.set(host, (hostCounts.get(host) || 0) + 1);
  if (host.includes("wikimedia") || host.includes("supabase.co")) {
    bad.push({ slug: d.name, reason: "blocked-host", first });
  }
  if (Array.isArray(recipe.recipeInstructions)) {
    for (const step of recipe.recipeInstructions) {
      const img = step?.image;
      if (typeof img === "string" && /wikimedia|supabase\.co/.test(img)) {
        bad.push({ slug: d.name, reason: "step-blocked-host", img });
        break;
      }
    }
  }
}

console.log(
  JSON.stringify(
    {
      recipes,
      missingImage,
      hosts: [...hostCounts.entries()].sort((a, b) => b[1] - a[1]),
      badCount: bad.length,
      bad: bad.slice(0, 20),
    },
    null,
    2
  )
);
