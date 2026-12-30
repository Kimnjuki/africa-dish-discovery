import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const TRUSTED = new Set([
  "qfctezxqcomhrasrsvjg.supabase.co",
  "mgjsolrcjxmtktlhehpz.supabase.co",
  "images.unsplash.com",
  "www.ladhaquest.com",
  "live.staticflickr.com",
  "thumb.wikimedia.org",
]);

const recipeRoot = resolve("public/recipe");
const urls = new Map();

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
  const images = Array.isArray(recipe.image) ? recipe.image : recipe.image ? [recipe.image] : [];
  for (const image of images) {
    try {
      const host = new URL(image).hostname;
      if (TRUSTED.has(host)) continue;
      if (!urls.has(image)) urls.set(image, d.name);
    } catch {
      console.log(JSON.stringify({ slug: d.name, image, status: "invalid-url" }));
    }
  }
}

const failures = [];
for (const [url, slug] of urls) {
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
    });
    const type = res.headers.get("content-type") || "";
    const ok = res.status === 200 && /^image\//i.test(type);
    const row = { slug, host: new URL(url).hostname, status: res.status, type, ok, url: url.slice(0, 160) };
    if (!ok) failures.push(row);
    console.log(JSON.stringify(row));
  } catch (err) {
    const row = { slug, status: 0, error: String(err?.message || err), url: url.slice(0, 160) };
    failures.push(row);
    console.log(JSON.stringify(row));
  }
}
console.log(JSON.stringify({ unique: urls.size, failures: failures.length, failed: failures }));
