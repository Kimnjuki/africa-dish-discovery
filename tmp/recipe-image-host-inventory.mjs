import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const recipeRoot = resolve("public/recipe");
const hostCounts = new Map();
const samples = new Map();
let recipes = 0;
let missingImage = 0;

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
  if (!samples.has(host)) samples.set(host, { slug: d.name, url: first });
}

const hosts = [...hostCounts.entries()].sort((a, b) => b[1] - a[1]);
console.log(JSON.stringify({ recipes, missingImage, hosts }, null, 2));

const fetchResults = [];
for (const [host, sample] of samples) {
  try {
    const res = await fetch(sample.url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    });
    fetchResults.push({
      host,
      slug: sample.slug,
      status: res.status,
      type: res.headers.get("content-type") || "",
      url: sample.url.slice(0, 140),
    });
  } catch (err) {
    fetchResults.push({ host, slug: sample.slug, status: 0, error: String(err?.message || err) });
  }
}
console.log(JSON.stringify({ fetchResults }, null, 2));
