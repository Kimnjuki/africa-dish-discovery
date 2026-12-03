import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jsonl = resolve(
  process.env.USERPROFILE || "",
  ".cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-transcripts/d99c09fe-35f5-4856-84a1-06abafa2badc/d99c09fe-35f5-4856-84a1-06abafa2badc.jsonl"
);
const segment = resolve(
  process.env.USERPROFILE || "",
  ".cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/agent-transcripts/d99c09fe-35f5-4856-84a1-06abafa2badc/compaction/segment_004.md"
);
const out = resolve(root, "data/morocco-content-pack-2026-12-03.json");

function tryParsePack(text) {
  if (!text || !text.includes("import_plan_for_cursor")) return null;
  // Prefer fenced or raw JSON object starting at _meta
  const idx = text.indexOf('"import_plan_for_cursor"');
  if (idx < 0) return null;
  // Walk backward to opening brace of root object
  let start = text.lastIndexOf("{\n  \"_meta\"", idx);
  if (start < 0) start = text.lastIndexOf('{"_meta"', idx);
  if (start < 0) start = text.lastIndexOf("{", idx);
  if (start < 0) return null;

  // Brace-match forward
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = text.slice(start, i + 1);
        try {
          const parsed = JSON.parse(slice);
          if (parsed?._meta && Array.isArray(parsed.dishes) && Array.isArray(parsed.recipes)) {
            return parsed;
          }
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function walk(value, hits) {
  if (!value) return;
  if (typeof value === "string") {
    if (value.includes("import_plan_for_cursor")) {
      const pack = tryParsePack(value);
      if (pack) hits.push(pack);
    }
    return;
  }
  if (typeof value === "object") {
    if (value._meta && value.dishes && value.recipes) hits.push(value);
    for (const k of Object.keys(value)) walk(value[k], hits);
  }
}

const hits = [];

for (const path of [jsonl, segment]) {
  try {
    const text = readFileSync(path, "utf8");
    console.log("Scanning", path, `(${text.length} chars)`);
    if (path.endsWith(".jsonl")) {
      for (const line of text.split(/\n/)) {
        if (!line.includes("import_plan_for_cursor")) continue;
        try {
          walk(JSON.parse(line), hits);
        } catch {
          const pack = tryParsePack(line);
          if (pack) hits.push(pack);
        }
      }
    } else {
      const pack = tryParsePack(text);
      if (pack) hits.push(pack);
    }
  } catch (err) {
    console.warn("Skip", path, err.message);
  }
}

if (!hits.length) {
  console.error("Morocco pack not found in transcript sources");
  process.exit(2);
}

hits.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length);
const best = hits[0];
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(best, null, 2));
console.log("Wrote", out);
console.log({
  dishes: best.dishes?.length,
  recipes: best.recipes?.length,
  ingredients: best.ingredients?.length,
  recipe_ingredients: best.recipe_ingredients?.length,
  ingredient_aliases: best.ingredient_aliases?.length,
  ingredient_substitutions: best.ingredient_substitutions?.length,
});
