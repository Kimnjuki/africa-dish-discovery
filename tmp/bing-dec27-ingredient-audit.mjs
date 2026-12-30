import { readFileSync, writeFileSync } from "node:fs";

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const rows = [];
for (let from = 0; ; from += 1000) {
  const r = await fetch(`${url}/rest/v1/recipes?select=slug,ingredients,steps&status=eq.published&order=slug`, {
    headers: { ...headers, Range: `${from}-${from + 999}` },
  });
  const page = await r.json();
  rows.push(...page);
  if (page.length < 1000) break;
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\bto taste\b/g, "")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(oes|es|s)$/, "");

const dupes = [];
const thin = [];
for (const row of rows) {
  const items = Array.isArray(row.ingredients) ? row.ingredients : [];
  const seen = new Map();
  for (const it of items) {
    const n = norm(typeof it === "string" ? it : it.name);
    if (!n) continue;
    seen.set(n, (seen.get(n) || 0) + 1);
  }
  const d = [...seen].filter(([, c]) => c > 1).map(([n]) => n);
  if (d.length) dupes.push({ slug: row.slug, duplicated: d });
  const steps = Array.isArray(row.steps) ? row.steps.length : 0;
  if (items.length <= 4 || steps <= 2) thin.push({ slug: row.slug, ingredients: items.length, steps });
}

writeFileSync("output/bing-dec27-ingredient-audit.json", `${JSON.stringify({ published: rows.length, dupes, thin }, null, 2)}\n`);
console.log(`published=${rows.length} withDuplicateIngredients=${dupes.length} thin(<=4 ingredients or <=2 steps)=${thin.length}`);
console.log(dupes.slice(0, 10).map((d) => `${d.slug}: ${d.duplicated.join(", ")}`).join("\n"));
