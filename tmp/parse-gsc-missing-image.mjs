import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = "tmp/gsc-missing-image";
const rows = [];

for (const f of readdirSync(dir).filter((x) => x.endsWith(".html")).sort()) {
  const html = readFileSync(join(dir, f), "utf8");
  const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const recipes = [];
  const types = [];
  for (const m of scripts) {
    try {
      const data = JSON.parse(m[1]);
      const nodes = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      types.push(nodes.map((n) => n && n["@type"]).join("+"));
      for (const n of nodes) {
        if (!n || typeof n !== "object") continue;
        const t = n["@type"];
        if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) recipes.push(n);
      }
    } catch (e) {
      types.push("parse-error");
    }
  }
  const img = recipes[0]?.image;
  const img0 = Array.isArray(img) ? img[0] : img || null;
  rows.push({
    file: f,
    bytes: html.length,
    title: (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "",
    robots: (html.match(/name=["']robots["'][^>]*content=["']([^"']+)/i) || [])[1] || "",
    canonical: (html.match(/rel=["']canonical["'][^>]*href=["']([^"']+)/i) || [])[1] || "",
    jsonldCount: scripts.length,
    types,
    recipeCount: recipes.length,
    hasImage: Boolean(img && (typeof img === "string" ? img.length : Array.isArray(img) ? img.length : true)),
    image: img0,
    imageCount: Array.isArray(img) ? img.length : img ? 1 : 0,
  });
}

console.log(JSON.stringify(rows, null, 2));
