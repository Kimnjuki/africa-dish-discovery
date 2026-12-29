/**
 * Each recipe's method is stored twice: recipes.steps (prerendered HTML, what search engines
 * read) and recipe_steps (what visitors see once the page has loaded). This finds published,
 * indexable recipes where the two disagree and repairs the cases that are safe to repair:
 *
 *   - recipes.steps has literal \uXXXX codes but otherwise the same words → use the clean text
 *   - slugs in RECORD_IS_BETTER → copy the fuller recipes.steps into recipe_steps
 *
 * Any other difference is only reported. Hidden (noindex) recipes are skipped on purpose: some
 * hold cookbook text in recipe_steps that must not be republished without a rights check.
 *
 *   node scripts/sync-recipe-step-copies.mjs           # report only
 *   node scripts/sync-recipe-step-copies.mjs --apply   # back up originals, then write
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Reviewed by hand on Dec 29 2026: recipe_steps held a shortened version. */
const RECORD_IS_BETTER = new Set(["sambusa", "sayadeya-rice"]);

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const logFile = resolve(root, "output", "recipe-step-copies-2026-12-29.json");

for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) {
    process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase URL + secret key required");

async function rest(path, init = {}) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers || {}) };
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`${init.method || "GET"} ${path.slice(0, 120)} → ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const write = (method, path, body) =>
  rest(path, { method, headers: { Prefer: "return=minimal" }, body: body === undefined ? undefined : JSON.stringify(body) });
async function all(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await rest(`${path}&offset=${offset}&limit=1000`);
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

const CODE = /\\u([0-9a-fA-F]{4})/g;
const hasCode = (s) => /\\u[0-9a-fA-F]{4}/.test(s || "");
const decode = (s) => s.replace(CODE, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
const stepText = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const recipes = await all("recipes?select=id,slug,steps,updated_at&status=eq.published&noindex=eq.false&order=id");
const rowsByRecipe = new Map();
for (const row of await all("recipe_steps?select=*&order=recipe_id,step_number")) {
  if (!rowsByRecipe.has(row.recipe_id)) rowsByRecipe.set(row.recipe_id, []);
  rowsByRecipe.get(row.recipe_id).push(row);
}

const plans = [];
const unresolved = [];
for (const recipe of recipes) {
  const record = (Array.isArray(recipe.steps) ? recipe.steps : []).map(stepText).filter(Boolean);
  const rows = rowsByRecipe.get(recipe.id) || [];
  const table = rows.map((r) => r.instruction.trim());
  if (!table.length || same(record, table)) continue;
  const before = { steps: recipe.steps, updated_at: recipe.updated_at, recipe_steps: rows };
  const plan = (fix, texts) =>
    plans.push({ slug: recipe.slug, id: recipe.id, fix, before, steps: texts.map((instruction, i) => ({ step: i + 1, instruction })) });
  if (record.some(hasCode) && !table.some(hasCode) && same(record.map(decode), table)) plan("codes", table);
  else if (RECORD_IS_BETTER.has(recipe.slug) && !record.some(hasCode)) plan("fuller", record);
  else unresolved.push(recipe.slug);
}
const ingredients = (await all("recipe_ingredients?select=id,recipe_id,raw_text&raw_text=like.*%5C%5Cu*&order=id")).filter((r) => hasCode(r.raw_text));

console.log(`${apply ? "APPLY" : "report"}: ${recipes.length} indexable recipes checked`);
console.log(`broken character codes: ${plans.filter((p) => p.fix === "codes").length} · visitors see the shorter method: ${plans.filter((p) => p.fix === "fuller").map((p) => p.slug).join(", ") || "0"}`);
console.log(`ingredient rows with codes: ${ingredients.length} · needs a person: ${unresolved.join(", ") || "none"}`);

if (apply && (plans.length || ingredients.length)) {
  if (existsSync(logFile)) throw new Error(`${logFile} already holds the originals; move it before applying again`);
  writeFileSync(logFile, `${JSON.stringify({ writtenAt: new Date().toISOString(), plans, ingredients }, null, 2)}\n`);
  console.log(`Logged originals → ${logFile}`);
  for (const p of plans) {
    if (p.fix === "fuller") {
      await write("DELETE", `recipe_steps?recipe_id=eq.${p.id}`);
      await write("POST", "recipe_steps", p.steps.map((s) => ({ recipe_id: p.id, step_number: s.step, instruction: s.instruction })));
    }
    // Last: the recipe_steps trigger rebuilds recipes.steps.
    await write("PATCH", `recipes?id=eq.${p.id}`, { steps: p.steps, updated_at: new Date().toISOString() });
  }
  for (const row of ingredients) await write("PATCH", `recipe_ingredients?id=eq.${row.id}`, { raw_text: decode(row.raw_text) });
  console.log(`Wrote ${plans.length} recipes and ${ingredients.length} ingredient rows`);
}
