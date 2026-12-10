import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}
const env = { ...loadEnv(), ...process.env };
const u = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const k = (env.SUPABASE_SECRET_KEY || "").replace(/^["']|["']$/g, "");
const h = { apikey: k, Authorization: `Bearer ${k}` };

const sample = await fetch(
  `${u}/rest/v1/recipes?select=*&slug=eq.bissap-senegal&limit=1`,
  { headers: h }
);
const s = await sample.json();
const row = s?.[0];
if (row) {
  console.log("bissap keys", Object.keys(row).sort().join(", "));
  console.log({
    item_type: row.item_type,
    category: row.category,
    cuisine_type: row.cuisine_type,
    ingredients_type: Array.isArray(row.ingredients) ? typeof row.ingredients[0] : typeof row.ingredients,
    ingredients_sample: row.ingredients?.slice?.(0, 2),
    steps_type: Array.isArray(row.steps) ? typeof row.steps[0] : typeof row.steps,
    steps_sample: row.steps?.slice?.(0, 2),
    history: String(row.history || "").slice(0, 200),
    verification_status: row.verification_status,
    region: row.region,
    tags: row.tags,
  });
} else console.log(s);

const cats = await fetch(
  `${u}/rest/v1/recipes?select=slug,name,country,category,item_type,tags&country=eq.Senegal&limit=40`,
  { headers: h }
);
const crows = await cats.json();
const catCount = {};
for (const r of crows) catCount[r.category || "?"] = (catCount[r.category || "?"] || 0) + 1;
console.log("\nSenegal categories", catCount);
console.log(
  "possible drinks",
  crows.filter((r) => /drink|juice|tea|bissap|café|cafe|wine|beer/i.test(`${r.name} ${r.category} ${(r.tags || []).join(" ")}`)).map((r) => ({ name: r.name, cat: r.category, tags: r.tags, item_type: r.item_type }))
);

const th = await fetch(`${u}/rest/v1/recipes?select=*&slug=eq.thieboudienne&limit=1`, { headers: h });
const t = (await th.json())?.[0];
console.log("\nthieboudienne", {
  category: t?.category,
  item_type: t?.item_type,
  ingredients: t?.ingredients?.slice?.(0, 3),
  steps: t?.steps?.slice?.(0, 2),
  cuisine_type: t?.cuisine_type,
  region: t?.region,
});
