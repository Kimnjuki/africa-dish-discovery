/**
 * Fix mangled Adémè Soup slug: ad-m-soup-togo → ademe-soup-togo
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
  env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || ""
).replace(/^["']|["']$/g, "");
const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function get(table, query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data;
}
async function patch(table, filter, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${table} ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

const OLD = "ad-m-soup-togo";
const NEW = "ademe-soup-togo";

const recipes = await get("recipes", `select=id,slug,name,summary,brief_description,tags&slug=eq.${OLD}`);
const dishes = await get("dishes", `select=id,slug,name,summary&or=(slug.eq.${OLD},name.ilike.*adém*)`);
console.log("recipes", recipes);
console.log("dishes", dishes?.slice?.(0, 5) || dishes);

if (!recipes[0]) {
  const already = await get("recipes", `select=id,slug,name&slug=eq.${NEW}`);
  console.log("already new?", already);
  process.exit(already[0] ? 0 : 1);
}

const r = recipes[0];
const tags = Array.isArray(r.tags) ? [...r.tags] : [];
for (const t of ["ademe", "adémè", "ademe soup", "ademe dessi", "crincrin", "jute leaves", "Togo"]) {
  if (!tags.includes(t)) tags.push(t);
}

const recipePatch = {
  slug: NEW,
  name: "Adémè Soup",
  summary:
    "Togolese adémè (jute leaf) draw soup with smoked fish, crab, and palm oil — served with akoumé, akpan, or rice.",
  brief_description:
    "How to make Togolese ademe soup (adémè déssi): slimy jute-leaf sauce with seafood and palm oil.",
  tags,
};

const updated = await patch("recipes", `id=eq.${r.id}`, recipePatch);
console.log("recipe →", updated?.[0]?.slug, updated?.[0]?.name);

for (const d of dishes || []) {
  if (d.slug === OLD || /adém|ademe/i.test(d.name || "")) {
    const ud = await patch("dishes", `id=eq.${d.id}`, {
      slug: NEW,
      name: "Adémè Soup",
      summary:
        "Togolese jute-leaf (adémè) draw soup eaten with akoumé or rice — West Africa’s crincrin / molokhia cousin.",
    });
    console.log("dish →", ud?.[0]?.slug, ud?.[0]?.name);
  }
}
