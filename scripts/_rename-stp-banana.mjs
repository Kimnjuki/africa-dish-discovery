/**
 * Rename live STP Banana -> Grilled Banana (merge v2 grilled-banana candidate).
 */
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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const SUPABASE_KEY = (
  env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_PUBLISHABLE_KEY || ""
).replace(/^["']|["']$/g, "");

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function patch(table, id, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${table} ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function get(table, query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data;
}

const recipes = await get(
  "recipes",
  "select=id,slug,name,summary,brief_description,tags&slug=eq.banana-sao-tome-and-principe"
);
const dishes = await get(
  "dishes",
  "select=id,slug,name,summary&slug=eq.banana-sao-tome-and-principe"
);

if (!recipes[0]) {
  console.log("Recipe not found");
  process.exit(1);
}

const r = recipes[0];
const tags = Array.isArray(r.tags) ? [...r.tags] : [];
for (const t of ["grilled", "banana assada", "snack"]) {
  if (!tags.includes(t)) tags.push(t);
}

const recipePatch = {
  name: "Grilled Banana",
  summary: "Grilled or boiled local banana, eaten as a snack or side in São Tomé and Príncipe.",
  brief_description: "Local banana grilled or boiled as a street snack (banana assada).",
  tags,
};

const updatedR = await patch("recipes", r.id, recipePatch);
console.log("Recipe updated:", updatedR?.[0]?.name, updatedR?.[0]?.slug);

if (dishes[0]) {
  const updatedD = await patch("dishes", dishes[0].id, {
    name: "Grilled Banana",
    summary: "Grilled or boiled local banana served as a snack or side.",
  });
  console.log("Dish updated:", updatedD?.[0]?.name, updatedD?.[0]?.slug);
}
