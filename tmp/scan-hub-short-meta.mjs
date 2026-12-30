import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

const files = walk("public").filter((f) => {
  const rel = relative("public", f).replace(/\\/g, "/");
  return !rel.startsWith("dish/") && !rel.startsWith("story/");
});

const rows = [];
for (const file of files) {
  const html = readFileSync(file, "utf8");
  const m = html.match(/<meta name="description" content="([^"]*)"/i);
  const desc = m ? m[1] : "";
  const robots = html.match(/<meta name="robots" content="([^"]*)"/i)?.[1] || "";
  const path = "/" + relative("public", file).replace(/\\/g, "/").replace(/\/index\.html$/, "").replace(/^index\.html$/, "");
  rows.push({ path, len: desc.length, desc, robots, recipe: path.startsWith("/recipe/") });
}

const hubs = rows.filter((r) => !r.recipe);
const recipes = rows.filter((r) => r.recipe);
console.log("indexable-ish html", rows.length, "hubs", hubs.length, "recipes", recipes.length);
console.log("hubs missing", hubs.filter((r) => !r.len).length);
console.log("hubs <70", hubs.filter((r) => r.len && r.len < 70).length);
console.log("hubs <120", hubs.filter((r) => r.len && r.len < 120).length);
console.log("--- hubs under 120 ---");
for (const r of hubs.filter((r) => r.len < 120).sort((a, b) => a.len - b.len)) {
  console.log(r.len, r.path, JSON.stringify(r.desc));
}
console.log("recipes under 50", recipes.filter((r) => r.len && r.len < 50).length);
console.log("recipes under 70", recipes.filter((r) => r.len && r.len < 70).length);
console.log("recipes under 120", recipes.filter((r) => r.len && r.len < 120).length);
