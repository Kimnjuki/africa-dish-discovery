/**
 * Rewrites recipes whose method was too thin to cook from. Text lives in scripts/data/thin-recipes/*.txt:
 *
 *   # recipe-slug
 *   serves 4 | prep 10 | cook 25 | rest 60 | category Side     (rest and category optional)
 *   about: replacement one-line description                      (optional)
 *   - 500 g yam, peeled and cubed
 *   1. First step.
 *   note: safety note                                           (optional)
 *
 *   node scripts/apply-thin-recipe-rewrites.mjs [--file 01]            # checks only
 *   node scripts/apply-thin-recipe-rewrites.mjs [--file 01] --offline  # checks without the database
 *   node scripts/apply-thin-recipe-rewrites.mjs [--file 01] --apply    # back up originals, then write
 *
 * recipe_ingredients is left alone: writing to it makes a trigger rebuild recipes.ingredients without unmatched rows.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";
import { nutritionFromIngredients } from "./lib/nutrition-from-ingredients.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = resolve(root, "scripts", "data", "thin-recipes");
const logFile = resolve(root, "output", "thin-recipe-rewrites-2026-12-29.json");
const apply = process.argv.includes("--apply");
const offline = process.argv.includes("--offline");
const only = process.argv.includes("--file") ? process.argv[process.argv.indexOf("--file") + 1] : "";

const words = (s) => (s.match(/\p{L}[\p{L}'’-]*/gu) || []).length;
const stepText = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || "").trim();
const lineText = (i) => (typeof i === "string" ? i : i?.display_text || i?.display || [i?.quantity, i?.unit, i?.name].filter(Boolean).join(" ")).trim();
const UNITS = "g|kg|ml|litres?|l|tbsp|tsp|cups?|cloves?|sprigs?|bunch(?:es)?|slices?|pieces?|strips?|pinch(?:es)?|cubes?|tins?|cans?|sticks?|handfuls?|heads?|stalks?|leaves";
const FREE_AMOUNT = /to taste|for (serving|garnish|dusting|greasing|brushing)|to serve|a pinch|optional/i;

function ingredientRow(display) {
  const [main, ...rest] = display.split(/,\s*/);
  const m = main.match(new RegExp(`^(?:about )?(\\d+(?:\\.\\d+)?)(?:\\s+(?:(small|medium|large|heaped|thick|thin)\\s+)?(${UNITS})\\b)?\\s+(?:of )?(.+)$`, "i"));
  const name = (m ? m[4] : main).replace(/\s*\([^)]*\)/g, "").trim();
  return {
    name, unit: m?.[3] || null, group: null, display, optional: /\boptional\b/i.test(display),
    quantity: m ? Number(m[1]) : null, preparation_note: rest.join(", ") || null,
  };
}

function parse(text, file) {
  return text.replace(/\r/g, "").split(/^# /m).slice(1).map((block) => {
    const [slug, head, ...lines] = block.trim().split("\n").map((l) => l.trim()).filter(Boolean);
    const def = { file, slug, ingredients: [], steps: [], bad: [] };
    for (const part of head.split("|")) {
      const [k, ...v] = part.trim().split(/\s+/);
      def[k] = k === "category" ? v.join(" ") : Number(v[0]);
    }
    for (const l of lines) {
      if (l.startsWith("- ")) def.ingredients.push(l.slice(2).trim());
      else if (/^\d+\. /.test(l)) def.steps.push(l.replace(/^\d+\. /, "").trim());
      else if (l.startsWith("about: ")) def.about = l.slice(7);
      else if (l.startsWith("note: ")) def.note = l.slice(6);
      else def.bad.push(l);
    }
    return def;
  });
}

const STOP = /^(fresh|ground|dried|water|large|small|medium|ripe|white|black|green|red|whole|firm|warm|cold|fine|finely|thinly|chopped|sliced|about|bunch|cloves?|pieces?|other|such|with|mixed|cooked|bottled|vegetable|just|turning|optional|taste|serving|plain|loose|food-grade|raw|hot|boiling|unsalted|leaves|leaf|powder|cubes?|stock)$/;
const SAFETY = [
  [/\bcassava\b(?! (flour|leaves|starch))|\bmanioc\b/i, /boil|steam|cook|simmer|bake|roast|fry/i, "cassava must be cooked"],
  [/kidney beans(?!.*(tin|can|cooked))/i, /boil/i, "kidney beans must boil"],
];

/** Problems that block writing, and warnings to read. */
function check(def, old, seen) {
  const stop = [], warn = [];
  const method = def.steps.join(" ");
  const all = method.toLowerCase();
  if (def.bad.length) stop.push(`unreadable lines: ${def.bad.join(" / ").slice(0, 120)}`);
  for (const k of ["serves", "prep", "cook"]) if (!Number.isFinite(def[k])) stop.push(`no ${k}`);
  if (def.rest != null && !Number.isFinite(def.rest)) stop.push("bad rest");
  if (def.steps.length < 4) stop.push("fewer than 4 steps");
  if (words(method) < 60) stop.push(`method only ${words(method)} words`);
  if (def.steps.some((s) => !/[.!)]$/.test(s))) stop.push("step without a full stop");
  if (/[—;]/.test(method + def.ingredients.join(" "))) warn.push("em dash or semicolon");
  for (const s of def.steps) {
    const key = s.toLowerCase();
    if (words(s) > 8 && seen.has(key) && seen.get(key) !== def.slug) stop.push(`step copied from ${seen.get(key)}: ${s.slice(0, 50)}`);
    seen.set(key, def.slug);
  }
  for (const i of def.ingredients) {
    if (!/^(about )?\d/.test(i) && !FREE_AMOUNT.test(i)) stop.push(`no amount: ${i}`);
    if (/\d\/\d|[½¼¾⅓⅔]/.test(i)) stop.push(`write fractions as decimals: ${i}`);
    const parts = ingredientRow(i).name.toLowerCase().split(/[^\p{L}-]+/u).filter((w) => w.length > 2 && !STOP.test(w));
    if (parts.length && !parts.some((w) => all.includes(w.replace(/(ies|oes|es|s|y)$/, "")))) warn.push(`not used in steps: ${i}`);
  }
  const mins = [...method.matchAll(/(\d+)(?: to (\d+))? minutes/g)].reduce((n, m) => n + Number(m[2] || m[1]), 0) + [...method.matchAll(/(\d+)(?: to (\d+))? hours?/g)].reduce((n, m) => n + 60 * Number(m[2] || m[1]), 0);
  const total = def.prep + def.cook + (def.rest || 0);
  if (mins > total * 1.35 + 10) warn.push(`steps add up to ${mins} min, times say ${total}`);
  if (def.cook === 0 && /\b(simmer|fry|boil|bake|roast|grill) (for|gently|until)/i.test(method)) warn.push("cook 0 but the method cooks");
  if (/\d+ minutes/.test(method) === false && def.cook > 0) warn.push("no minutes given anywhere");
  const full = `${def.ingredients.join(" ")}`;
  for (const [food, needs, why] of SAFETY) if (food.test(full) && !needs.test(method)) stop.push(why);
  if (/chicken|poultry|turkey|guinea fowl/i.test(full) && !/pink|clear|cooked through|74|75|falling|tender|fall/i.test(method)) warn.push("chicken: no doneness test");
  if (old) {
    const before = old.ingredients.map(lineText);
    const now = { name: old.name, ingredients: def.ingredients.map((display) => ({ display })) };
    for (const label of ["gluten-free", "dairy-free", "nut-free", "vegetarian", "vegan", "halal"]) {
      const was = dietLabelConflict(label, { name: old.name, ingredients: old.ingredients });
      const is = dietLabelConflict(label, now);
      if (is && !was) warn.push(`adds something not ${label}: ${is}`);
    }
    const nowText = `${full} ${method}`.toLowerCase();
    for (const line of before) {
      const parts = line.toLowerCase().replace(/\([^)]*\)/g, " ").split(/[^\p{L}]+/u).filter((w) => w.length > 3 && !STOP.test(w) && !/^(cups?|tbsp|tablespoons?|teaspoons?|pounds?|ounces?|grams?|litres?|liters?|needed|kosher|freshly|peeled|minced|diced|crushed|grated|halved|into|deep|frying|clean|bottle)$/.test(w));
      if (parts.length && !parts.some((w) => nowText.includes(w.replace(/(ies|oes|es|s|y)$/, "")))) warn.push(`dropped: ${line}`);
    }
  }
  return { stop, warn };
}

const files = readdirSync(dir).filter((f) => f.endsWith(".txt") && f.startsWith(only)).sort();
const defs = files.flatMap((f) => parse(readFileSync(resolve(dir, f), "utf8"), f));
const twice = defs.map((d) => d.slug).filter((s, i, a) => a.indexOf(s) !== i);
if (twice.length) console.log("written twice:", twice.join(", "));

for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
async function rest(path, init = {}) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal", ...(init.headers || {}) };
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers });
      const text = await res.text();
      if (!res.ok) throw Object.assign(new Error(`${init.method || "GET"} ${path.slice(0, 100)} → ${res.status} ${text}`), { final: res.status < 500 });
      return text ? JSON.parse(text) : null;
    } catch (error) {
      if (error.final || attempt === 4) throw error;
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
}

const rows = new Map();
if (offline) {
  for (const r of JSON.parse(readFileSync(resolve(root, "tmp", "recipes-full.json"), "utf8"))) rows.set(r.slug, r);
} else {
  if (!url || !key) throw new Error("Supabase URL + secret key required");
  for (let i = 0; i < defs.length; i += 40) {
    const list = defs.slice(i, i + 40).map((d) => `"${d.slug}"`).join(",");
    for (const r of await rest(`recipes?select=*&slug=in.(${encodeURIComponent(list)})`)) rows.set(r.slug, r);
  }
}

/** Allergens present in the new list. Only ever added to the stored tags, never used to remove one. */
const ALLERGENS = [
  ["peanut", /\b(peanuts?|groundnuts?)\b/i, /^peanuts?$/],
  ["nuts", /\b(almonds?|cashews?|walnuts?|hazelnuts?|pistachios?|pecans?|macadamias?|pine nuts)\b/i, /^nuts$/],
  ["sesame", /\b(sesame|tahini?a?)\b/i, /^sesame$/],
  ["egg", /\beggs?\b(?! ?plant)/i, /^eggs?$/],
  ["shellfish", /\b(prawns?|shrimps?|crabs?|crayfish|lobsters?|mussels|clams|oysters?(?! sauce)|octopus|squid|calamari|cuttlefish|langoustines?|snails?)\b/i, /^(shellfish|crustacean)$/],
  ["fish", /\b(fish|cod|tilapia|mackerel|sardines?|tuna|salmon|hake|snapper|anchov(y|ies)|herring|shark|barracuda|grouper|catfish)\b(?! stock cube-free)/i, /^fish$/],
];
function allergensFor(old, def) {
  const lines = def.ingredients.join(" | ");
  const now = { name: "", ingredients: def.ingredients.map((display) => ({ display })) };
  const tags = (old.allergen_tags || []).filter((t) => t !== "none");
  for (const [tag, re, known] of ALLERGENS) if (re.test(lines) && !tags.some((t) => known.test(t))) tags.push(tag);
  if (dietLabelConflict("gluten-free", now) && !tags.includes("gluten")) tags.push("gluten");
  if (dietLabelConflict("dairy-free", now) && !tags.some((t) => /^(dairy|milk)$/.test(t))) tags.push("dairy");
  return tags.length ? tags : old.allergen_tags;
}

const seen = new Map();
const plans = [];
let blocked = 0, warned = 0;
const unknownFood = {};
for (const def of defs) {
  const old = rows.get(def.slug);
  const { stop, warn } = check(def, old, seen);
  if (!old) stop.unshift("no such recipe");
  // Home-brewed grain drinks: most of the grain is strained out, so its calories would be wrong.
  const brewed = /contains alcohol/i.test(def.note || "") && /\b(millet|sorghum|maize|grain)\b/i.test(def.ingredients.join(" ")) && !/spirit/i.test(def.ingredients.join(" "));
  const nutrition = brewed ? { missing: "brewed from grain" } : nutritionFromIngredients(def.ingredients, def.serves);
  if (nutrition.missing) (unknownFood[nutrition.missing] ??= []).push(def.slug);
  else if (nutrition.calories > 1100 || (nutrition.calories < 60 && !/drink/i.test(def.category || old?.category || ""))) warn.push(`check nutrition: ${nutrition.calories} kcal`);
  if (stop.length) blocked += 1;
  if (warn.length) warned += 1;
  if (stop.length || warn.length) console.log(`${def.slug} [${def.file}]${stop.map((x) => `\n   STOP ${x}`).join("")}${warn.map((x) => `\n   - ${x}`).join("")}`);
  plans.push({ def, old, nutrition });
}
console.log(`\n${defs.length} recipes in ${files.length} files: ${blocked} blocked, ${warned} with warnings, ${Object.values(unknownFood).flat().length} without nutrition`);
if (process.argv.includes("--foods")) for (const [line, slugs] of Object.entries(unknownFood)) console.log(`  no value: ${line} (${slugs.join(", ")})`);
if (process.argv.includes("--kcal")) for (const p of plans) if (!p.nutrition.missing) console.log(`  ${p.def.slug}: ${p.nutrition.calories} kcal P${p.nutrition.protein} C${p.nutrition.carbs} F${p.nutrition.fats} (was ${p.old?.calories})`);

if (apply) {
  if (blocked || twice.length) throw new Error("Fix the blocked recipes first");
  const log = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : {};
  const work = plans.map(({ def, old, nutrition }) => {
    const after = {
      servings: def.serves, prep_time_minutes: def.prep, cook_time_minutes: def.cook, passive_time_minutes: def.rest || null,
      ingredients: def.ingredients.map(ingredientRow),
      steps: def.steps.map((instruction, i) => ({ step: i + 1, instruction })),
      allergen_tags: allergensFor(old, def),
      ...(def.category ? { category: def.category } : {}),
      ...(def.about ? { summary: def.about, brief_description: def.about } : {}),
      ...(def.note ? { safety_notes: def.note } : {}),
      ...(nutrition.missing ? {} : nutrition),
      updated_at: new Date().toISOString(),
    };
    // A second run must not replace the true originals with the first rewrite.
    log[def.slug] = { ...Object.fromEntries(["id", "noindex", ...Object.keys(after), "summary", "brief_description", "category", "safety_notes", "calories", "protein", "carbs", "fats"].map((k) => [k, old[k]])), ...log[def.slug] };
    return { id: old.id, after };
  });
  writeFileSync(logFile, `${JSON.stringify(log, null, 1)}\n`);
  let done = 0;
  const queue = [...work];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { id, after } = job;
      await rest(`recipe_steps?recipe_id=eq.${id}`, { method: "DELETE" });
      await rest("recipe_steps", { method: "POST", body: JSON.stringify(after.steps.map((s) => ({ recipe_id: id, step_number: s.step, instruction: s.instruction }))) });
      // Last, because the recipe_steps trigger rebuilds recipes.steps.
      await rest(`recipes?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(after) });
      done += 1;
      if (done % 50 === 0) console.log(`  ${done}/${work.length}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`Wrote ${done}. Originals: ${logFile}`);
}
