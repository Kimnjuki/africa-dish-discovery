import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" };
const slugs = "kaak-warka,mbesses,zlabia,mbakbka,mofletta,black-tahina,sfinz,cassava-leaves-uganda";
const r = await fetch(`${url}/rest/v1/recipes?select=*&slug=in.(${slugs})`, { headers });
for (const x of await r.json()) {
  console.log("=====", x.slug, "|", x.name, "|", x.country, "| dish_id", Boolean(x.dish_id));
  for (const k of ["summary", "brief_description", "history", "prep_time", "prep_time_minutes", "cook_time", "cook_time_minutes", "passive_time_minutes", "total_time_minutes", "servings", "calories", "protein", "carbs", "fats", "category", "difficulty", "allergen_tags", "dietary_tags", "heat_level", "safety_notes", "is_verified_authentic", "verification_status", "content_rights_status", "image_url"]) if (x[k] != null && x[k] !== "") console.log(`${k}:`, JSON.stringify(x[k]));
  console.log("ingredients:", JSON.stringify(x.ingredients));
  console.log("steps:", JSON.stringify(x.steps));
}
for (const f of ["status=eq.published&noindex=eq.true", "status=eq.published&noindex=is.null", "status=eq.published&is_verified_authentic=eq.true"]) {
  const c = await fetch(`${url}/rest/v1/recipes?select=slug&${f}&limit=20`, { headers });
  console.log(f, c.headers.get("content-range"), (await c.json()).map((x) => x.slug).slice(0, 8).join(", "));
}
