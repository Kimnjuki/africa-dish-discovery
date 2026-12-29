/**
 * Rebuild recipe_ingredients from recipes.ingredients and list the lines that still have no
 * matching ingredient. The database does this by itself whenever a recipe is saved; run it after
 * adding ingredients or aliases, so older recipes pick up the new matches.
 *
 *   node scripts/sync-recipe-ingredients.mjs           # report only
 *   node scripts/sync-recipe-ingredients.mjs --apply   # rebuild every recipe, then report
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase URL + secret key required");

async function rest(path, init = {}) {
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(`${path.slice(0, 100)} → ${res.status} ${await res.text()}`);
  return res.json();
}
async function all(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await rest(`${path}&order=id&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

if (process.argv.includes("--apply")) {
  const ids = (await all("recipes?select=id")).map((r) => r.id);
  let lines = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let id = ids.pop(); id; id = ids.pop()) {
      lines += await rest("rpc/sync_recipe_ingredients_from_json", { method: "POST", body: JSON.stringify({ p_recipe: id }) });
    }
  }));
  console.log(`Rebuilt ${lines} ingredient lines`);
}

const rows = await all("recipe_ingredients?select=id,ingredient_id,ingredient_name");
const open = rows.filter((r) => !r.ingredient_id);
const counts = new Map();
for (const r of open) {
  const name = String(r.ingredient_name || "").toLowerCase();
  counts.set(name, (counts.get(name) || 0) + 1);
}
console.log(`${rows.length} lines, ${rows.length - open.length} matched, ${open.length} without a match`);
console.log([...counts].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([n, c]) => `${c}  ${n}`).join("\n"));
