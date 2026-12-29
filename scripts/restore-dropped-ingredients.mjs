/**
 * The 13 Dec 2026 ingredient import (t13) rebuilt recipes.ingredients from matched rows only, so
 * lines it could not match ("2 pounds whole blue crabs") disappeared and many amounts were lost.
 * The recipe pages committed that day still hold the full original lists; this puts them back.
 *
 * Skipped: recipes rewritten since, and lists that gained real content since.
 * Only recipes.ingredients is written. Do not insert into recipe_ingredients afterwards without
 * checking: its trigger rebuilds recipes.ingredients and would drop unmatched lines again.
 *
 *   node scripts/restore-dropped-ingredients.mjs           # report only
 *   node scripts/restore-dropped-ingredients.mjs --apply   # back up originals, then write
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_COMMIT = "588c09114";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const logFile = resolve(root, "output", "restored-ingredients-2026-12-29.json");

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

const ascii = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const hasAmount = (s) => /\d|[½¼¾⅓⅔⅛]/.test(s);

function lineText(i) {
  if (typeof i === "string") return i.trim();
  const display = String(i.display || i.display_text || i.raw_text || i.text || "").trim();
  if (display) return display;
  const name = i.name || i.ingredient || i.item || "";
  return [i.quantity ?? i.amount ?? "", i.unit, name].filter(Boolean).join(" ").trim();
}
const STOP = /^(cup|tbsp|tsp|tablespoon|teaspoon|pound|large|medium|small|piece|fresh|dried|ground|chopped|optional|the|and|for|with|taste|gram|liter|litre)$/;
const keyWords = (s) =>
  ascii(s.toLowerCase()).replace(/[^a-z\s]/g, " ").split(/\s+/).map((w) => w.replace(/(es|s)$/, "")).filter((w) => w.length > 2 && !STOP.test(w));
const overlaps = (a, list) => {
  const w = keyWords(a);
  return !w.length || list.some((b) => keyWords(b).some((x) => w.includes(x)));
};

const FRACTIONS = { 0.25: "1/4", 0.5: "1/2", 0.75: "3/4", 0.33: "1/3", 0.67: "2/3" };
function tidy(text) {
  return text
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, " ")
    .replace(/^to taste (.+)$/i, "$1, to taste")
    .replace(/^for serving (.+)$/i, "$1, for serving")
    .replace(/\bleaves bay leaves\b/i, "bay leaves")
    .replace(/\bcloves? garlic cloves?( minced| sliced| crushed)?/i, (_, how) => `garlic cloves${how ? `,${how}` : ""}`)
    .replace(/\bwhole whole\b/i, "whole")
    .replace(/^(\d+) pinch pinch of\b/i, "$1 pinch of")
    .replace(/^(\d*)\.(25|5|75|33|67)(?=\s)/, (m, whole, part) => {
      const f = FRACTIONS[Number(`0.${part}`)];
      return Number(whole) ? `${Number(whole)} ${f}` : f;
    })
    .trim();
}

const UNIT = /^(kg|g|mg|ml|cl|l|litres?|liters?|cups?|tbsp|tablespoons?|tsp|teaspoons?|pounds?|lbs?|oz|ounces?|grams?|kilograms?|cloves?|bunch(?:es)?|pinch(?:es)?|pieces?|cans?|tins?|sticks?|sprigs?|heads?|inch|slices?|cubes?|handfuls?|dash(?:es)?|packets?|whole|large|medium|small)\b\.?\s*/i;
function toRow(line) {
  let rest = line, quantity = null, unit = null;
  const q = rest.match(/^(\d+)\s+(\d)\/(\d)\s+|^(\d)\/(\d)\s+|^(\d+(?:\.\d+)?)\s*(?![\d./–-])/);
  if (q) {
    quantity = q[1] ? Number(q[1]) + q[2] / q[3] : q[4] ? q[4] / q[5] : Number(q[6]);
    rest = rest.slice(q[0].length);
    const u = rest.match(UNIT);
    if (u && u[0].length < rest.length) {
      unit = u[1].toLowerCase();
      rest = rest.slice(u[0].length).replace(/^of /i, "");
    }
  }
  rest = rest.replace(/^optional:\s*/i, "").replace(/^\d[\d./]*\s*[-\u2013]\s*\d[\d./]*\s*/, "").replace(UNIT, "").trim() || rest;
  const first = rest.split(/,|\(/)[0].trim();
  const name = (/^(fresh|dried|large|small|whole|ripe|clean|raw)?$/i.test(first) ? rest.split("(")[0].trim() : first) || line;
  return { name, display: line, quantity, unit, group: null, optional: /\boptional\b/i.test(line), preparation_note: null };
}

const recipes = [];
for (let offset = 0; ; offset += 500) {
  const page = await rest(`recipes?select=id,slug,ingredients,steps&status=eq.published&order=id&offset=${offset}&limit=500`);
  recipes.push(...page);
  if (page.length < 500) break;
}

const slugs = [...new Set(recipes.flatMap((r) => [r.slug, ascii(r.slug)]))];
const git = spawnSync("git", ["cat-file", "--batch"], {
  cwd: root, input: `${slugs.map((s) => `${SOURCE_COMMIT}:public/recipe/${s}/index.html`).join("\n")}\n`, maxBuffer: 1 << 30,
}).stdout;
const original = new Map();
for (let i = 0, n = 0; i < git.length; n++) {
  const eol = git.indexOf(10, i);
  const size = git.subarray(i, eol).toString().match(/ blob (\d+)$/)?.[1];
  i = eol + 1;
  if (!size) continue;
  const html = git.subarray(i, i + Number(size)).toString("utf8");
  i += Number(size) + 1;
  for (const [, json] of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(json);
      if (data["@type"] === "Recipe") original.set(slugs[n], (data.recipeIngredient || []).map(tidy).filter(Boolean));
    } catch { /* not this script's concern */ }
  }
}
if (original.size < 1000) throw new Error(`only ${original.size} original pages found in ${SOURCE_COMMIT}`);

const rewritten = new Set();
for (const file of ["maghreb-recipe-rewrites-2026-12-29.json", "placeholder-recipe-fixes-2026-12-29.json", "bing-dec27-content-fixes.json"]) {
  const path = resolve(root, "output", file);
  if (existsSync(path)) for (const m of readFileSync(path, "utf8").matchAll(/"slug":\s*"([^"]+)"/g)) rewritten.add(m[1]);
}

const plans = [];
for (const r of recipes) {
  const before = original.get(r.slug) || original.get(ascii(r.slug));
  if (!before?.length || rewritten.has(r.slug)) continue;
  const now = (r.ingredients || []).map(lineText).filter(Boolean);
  const lost = before.filter((l) => !overlaps(l, now));
  const added = now.filter((l) => !overlaps(l, before));
  const amounts = [before.filter(hasAmount).length, now.filter(hasAmount).length];
  const distinct = new Set(now.map((l) => keyWords(l).sort().join(" "))).size;
  const damaged = added.length ? amounts[1] <= amounts[0] : lost.length || amounts[0] > amounts[1] || before.length > distinct;
  if (!damaged) continue;
  // The import padded short lists with salt, water and oil; keep those only where the method uses them.
  const method = JSON.stringify(r.steps || []).toLowerCase();
  const used = added.filter((l) => /^(salt|water|oil)$/i.test(l) && new RegExp(`\\b${l.toLowerCase()}\\b`).test(method));
  plans.push({ id: r.id, slug: r.slug, lost, added: added.filter((l) => !used.includes(l)), before: r.ingredients, after: [...before, ...used].map(toRow) });
}
console.log(`${plans.length} recipes to restore; ${plans.filter((p) => p.lost.length).length} had lost ingredients (${plans.reduce((n, p) => n + p.lost.length, 0)} lines)`);
if (process.argv.includes("--show")) {
  for (const p of plans) console.log(`${p.slug} +[${p.lost.join("; ")}]${p.added.length ? ` drops [${p.added.join("; ")}]` : ""}\n    ${p.after.map((i) => `${i.quantity ?? "-"}|${i.unit ?? "-"}|${i.name}`).join("; ").slice(0, 400)}`);
}

if (!apply) console.log("Report only. Add --apply to write.");
else if (plans.length) {
  const earlier = existsSync(logFile) ? JSON.parse(readFileSync(logFile, "utf8")) : [];
  writeFileSync(logFile, `${JSON.stringify([...earlier, ...plans], null, 1)}\n`);
  for (const p of plans) {
    await rest(`recipes?id=eq.${p.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ingredients: p.after }) });
  }
  console.log(`Restored ${plans.length}. Previous lists: ${logFile}`);
}
