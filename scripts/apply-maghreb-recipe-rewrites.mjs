/**
 * Hidden Algerian and Tunisian recipes (Dec 29 2026): replaces placeholder steps with original,
 * researched recipes and clears noindex, so each page can return to search once it has a method.
 *
 * Still hidden on purpose, because the dish could not be verified:
 *   ziri-zouna, ziri-zouna-printaniere, kalouche, bichak
 * mahjouba is the same dish as mhadjeb and redirects there (recipeSlugAliases.mjs).
 *
 *   node scripts/apply-maghreb-recipe-rewrites.mjs           # dry run + checks
 *   node scripts/apply-maghreb-recipe-rewrites.mjs --apply   # write + log before/after
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FOOD, RECIPES } from "./data/maghreb-recipes-2026-12.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const COUNTRY_ID = {
  Algeria: "3556d454-2971-481d-8b21-823d3f6ae06c",
  Libya: "6082d0de-556e-4fca-bce9-46da93d240da",
  Tunisia: "f07e0f3a-6129-441d-870d-4d799b40a340",
};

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

const parseIngredient = ([display, name, quantity, unit, food, grams, { note = null, group = null, optional = false, base = name } = {}]) => ({
  base, food, grams,
  row: { name, unit, group, display, optional, quantity, preparation_note: note },
});

/** Allergens implied by what is in the ingredient list; must match the declared tags exactly. */
const ALLERGEN_FOODS = {
  gluten: ["flour", "semolina", "barley", "wheat", "freekeh", "pasta", "bread", "sheets"],
  dairy: ["butter", "ghee", "milk", "cheese"],
  egg: ["egg", "yolk"],
  nuts: ["almonds", "walnuts", "hazelnuts", "pistachios"],
  sesame: ["sesame"],
  fish: ["tuna"],
};
const MEAT = ["lamb", "beef", "mince", "liver", "chicken", "trotters", "tripe", "tuna"];

function check(slug, def, items) {
  const problems = [];
  const foods = new Set(items.map((i) => i.food).filter(Boolean));
  const has = (list) => list.some((f) => foods.has(f));
  const implied = Object.keys(ALLERGEN_FOODS).filter((a) => has(ALLERGEN_FOODS[a]) || (a === "sesame" && items.some((i) => /sesame/i.test(i.row.name))));
  if (implied.sort().join() !== [...def.allergens].sort().join()) problems.push(`allergens ${def.allergens} but list implies ${implied}`);
  const claims = { "dairy-free": !def.allergens.includes("dairy"), "gluten-free": !def.allergens.includes("gluten"), "nut-free": !def.allergens.includes("nuts"), vegetarian: !has(MEAT), vegan: !has([...MEAT, "butter", "ghee", "milk", "cheese", "egg", "yolk", "honey"]) };
  for (const [tag, ok] of Object.entries(claims)) {
    if (def.diets.includes(tag) && !ok) problems.push(`claims ${tag} wrongly`);
    if (!def.diets.includes(tag) && ok) problems.push(`could claim ${tag}`);
  }
  if (def.summary.length < 140 || def.summary.length > 160) problems.push(`summary ${def.summary.length} chars`);
  if (def.steps.length < 6) problems.push("too few steps");
  const text = def.steps.join(" ").toLowerCase();
  for (const { row } of items) {
    const words = row.name.toLowerCase().split(/[\s-]+/).filter((w) => w.length > 2 && !/^(fresh|ground|dried|water|melted|green|black|extra|virgin|fine|medium|warm)$/.test(w));
    if (words.length && !words.some((w) => text.includes(w.replace(/(ies|es|s)$/, "")))) problems.push(`not named in steps: ${row.name}`);
  }
  for (const i of items) if (i.food && !FOOD[i.food]) problems.push(`no food value ${i.food}`);
  return problems;
}

const slugs = Object.keys(RECIPES);
const rows = new Map((await rest(`recipes?select=*&slug=in.(${slugs.join(",")})`)).map((r) => [r.slug, r]));
const linked = new Map();
const plans = [];
for (const slug of slugs) {
  const def = RECIPES[slug];
  const recipe = rows.get(slug);
  if (!recipe) throw new Error(`missing recipe ${slug}`);
  const items = def.ingredients.map(parseIngredient);
  const total = [0, 1, 2, 3].map((n) => items.reduce((sum, i) => sum + (i.food ? (FOOD[i.food][n] * i.grams) / 100 : 0), 0) / def.servings);
  const [calories, protein, carbs, fats] = total.map(Math.round);
  const country = def.country || recipe.country;
  const category = def.category || recipe.category;

  for (const { base } of items) {
    if (linked.has(base)) continue;
    const hit = await rest(`ingredients?select=id&name=ilike.${encodeURIComponent(base)}&order=name&limit=1`);
    linked.set(base, hit[0]?.id || null);
  }
  const used = new Set();
  const after = {
    name: def.name || recipe.name,
    country, category,
    country_id: COUNTRY_ID[country],
    tags: [country, "North Africa", "African", category],
    summary: def.summary,
    brief_description: def.brief,
    history: def.history,
    servings: def.servings,
    prep_time_minutes: def.prep,
    passive_time_minutes: def.rest,
    cook_time_minutes: def.cook,
    difficulty: def.difficulty,
    calories, protein, carbs, fats,
    allergen_tags: def.allergens,
    dietary_tags: def.diets,
    safety_notes: def.safety || null,
    history_sources: def.sources || [],
    ingredients: items.map((i) => i.row),
    steps: def.steps.map((instruction, i) => ({ step: i + 1, instruction })),
    content_rights_status: "original",
    rights_notes: "Written for LadhaQuest on 2026-12-29 from general research on the dish; no source text reused.",
    noindex: false,
    updated_at: new Date().toISOString(),
  };
  plans.push({
    slug, recipeId: recipe.id, after,
    before: {
      recipe: Object.fromEntries(Object.keys(after).map((k) => [k, recipe[k]])),
      recipe_steps: await rest(`recipe_steps?select=*&recipe_id=eq.${recipe.id}&order=step_number`),
      recipe_ingredients: await rest(`recipe_ingredients?select=*&recipe_id=eq.${recipe.id}&order=sort_order`),
    },
    steps: def.steps.map((instruction, i) => ({ recipe_id: recipe.id, step_number: i + 1, instruction })),
    ingredients: items.flatMap(({ base, row }, i) => {
      const id = linked.get(base);
      if (!id || used.has(id)) return [];
      used.add(id);
      return [{
        recipe_id: recipe.id, ingredient_id: id, quantity: row.quantity == null ? null : String(row.quantity), unit: row.unit,
        display_text: row.display, raw_text: row.display, preparation_note: row.preparation_note, group_label: row.group,
        is_optional: row.optional, sort_order: i, source: "ladhaquest-rewrite-2026-12-29",
      }];
    }),
    problems: check(slug, def, items),
  });
}

console.log(`${apply ? "APPLY" : "dry run"}: ${plans.length} recipes`);
for (const p of plans) {
  const a = p.after;
  console.log(`${p.slug} [${a.country}] "${a.name}" · ${a.calories} kcal P${a.protein} C${a.carbs} F${a.fats} · ${a.servings} servings · ${a.ingredients.length} ingredients (${p.ingredients.length} linked) · ${p.steps.length} steps${p.problems.length ? `\n   ! ${p.problems.join("\n   ! ")}` : ""}`);
}
console.log("No ingredients-table match:", [...linked].filter(([, id]) => !id).map(([n]) => n).join(", ") || "none");
const blocking = plans.flatMap((p) => p.problems.filter((x) => /allergens|wrongly|summary|few steps|food value/.test(x)).map((x) => `${p.slug}: ${x}`));

if (apply) {
  if (blocking.length) throw new Error(`Fix first:\n${blocking.join("\n")}`);
  // Log first: the originals must be on disk before anything is overwritten.
  const out = resolve(root, "output", "maghreb-recipe-rewrites-2026-12-29.json");
  mkdirSync(dirname(out), { recursive: true });
  if (existsSync(out)) {
    // Re-run: keep the originals captured the first time.
    const first = JSON.parse(readFileSync(out, "utf8")).plans;
    for (const p of plans) p.before = first.find((f) => f.slug === p.slug)?.before ?? p.before;
  }
  writeFileSync(out, `${JSON.stringify({ writtenAt: new Date().toISOString(), plans }, null, 2)}\n`);
  console.log(`Logged originals → ${out}`);
  for (const p of plans) {
    await write("DELETE", `recipe_steps?recipe_id=eq.${p.recipeId}`);
    await write("POST", "recipe_steps", p.steps);
    await write("DELETE", `recipe_ingredients?recipe_id=eq.${p.recipeId}`);
    await write("POST", "recipe_ingredients", p.ingredients);
    // After recipe_steps: its trigger rebuilds recipes.steps, so the JSON column is written last.
    await write("PATCH", `recipes?slug=eq.${p.slug}`, p.after);
  }
  console.log(`Wrote ${plans.length} recipes`);
}
