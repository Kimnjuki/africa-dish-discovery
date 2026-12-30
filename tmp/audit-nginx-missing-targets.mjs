import { existsSync, readFileSync } from "node:fs";

const nginx = readFileSync("nginx.conf", "utf8");
const maps = [
  ["dish", /map \$lq_dish_path \$lq_dish_recipe_redirect \{([\s\S]*?)\n\}/],
  ["alias", /map \$lq_recipe_alias_path \$lq_recipe_alias_redirect \{([\s\S]*?)\n\}/],
  ["soft", /map \$lq_dish_path \$lq_soft404_redirect \{([\s\S]*?)\n\}/],
];

function parse(block) {
  const out = [];
  for (const line of block.split("\n")) {
    const m = line.match(/^\s+(\S+)\s+(\S+);/);
    if (m && m[1] !== "default") out.push([m[1], m[2]]);
  }
  return out;
}

const missing = [];
for (const [name, re] of maps) {
  const m = nginx.match(re);
  if (!m) {
    console.log("missing map", name);
    continue;
  }
  for (const [from, to] of parse(m[1])) {
    if (!to.startsWith("/recipe/")) continue;
    const slug = to.slice(8);
    if (!existsSync(`public/recipe/${slug}/index.html`)) missing.push({ name, from, to });
  }
}
console.log("nginx 301s to missing recipe shells", missing.length);
const byTo = new Map();
for (const row of missing) {
  if (!byTo.has(row.to)) byTo.set(row.to, []);
  byTo.get(row.to).push(`${row.name}:${row.from}`);
}
for (const [to, froms] of byTo) console.log(to, froms.length, froms.slice(0, 6).join(" | "));
