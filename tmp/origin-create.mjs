// Step 1: create the corrected recipes as drafts (copied from the old rows) so the rewrite script can fill them in.
import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const { rows } = JSON.parse(readFileSync("output/wrong-country-recipes-before-2026-12-29.json", "utf8"));
const NEW = { "kanya-sierra-leone": ["kanya-chad", "Kanya"], "kittley-torborgee-liberia": ["kittelly-liberia", "Kittley Torborgee"], "torborgee-liberia": ["torbojee-liberia", "Torborgee"], "benachin-meat-senegal": ["benachin-fish-senegal", "Benachin with Meat"] };
const KEEP = ["is_african", "continent", "servings", "difficulty", "variant_type", "cultural_heritage_status", "content_rights_status", "geo_scope", "country", "country_id", "category", "prep_time_minutes", "cook_time_minutes", "ingredients", "steps", "occasion_tags", "summary", "allergen_tags"];
for (const [slug, [from, name]] of Object.entries(NEW)) {
  const have = await (await fetch(`${url}/rest/v1/recipes?slug=eq.${slug}&select=id`, { headers: H })).json();
  if (have.length) { console.log("exists", slug); continue; }
  const old = rows.find((r) => r.slug === from);
  const body = { ...Object.fromEntries(KEEP.filter((k) => old[k] != null).map((k) => [k, old[k]])), slug, name, status: "draft", noindex: true, is_verified_authentic: false };
  if (slug === "kittley-torborgee-liberia" || slug === "kanya-sierra-leone") body.allergen_tags = [];
  const r = await fetch(`${url}/rest/v1/recipes`, { method: "POST", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify(body) });
  const t = await r.text(); console.log(r.status, slug, r.ok ? JSON.parse(t)[0].id : t.slice(0, 400));
}
