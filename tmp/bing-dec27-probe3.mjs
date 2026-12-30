import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const slugs = process.argv.slice(2);
const r = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,status,noindex,country,summary,image_url,history,prep_time_minutes,cook_time_minutes,servings,calories,protein,carbs,fats,is_african,content_rights_status,updated_at&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
for (const row of await r.json()) {
  console.log(
    [row.slug, row.status, `noindex=${row.noindex}`, row.country, `rights=${row.content_rights_status}`, `kcal=${row.calories}`, `p=${row.protein}`, `c=${row.carbs}`, `f=${row.fats}`, `hist=${(row.history || "").length}`].join(" | ")
  );
  if (process.env.FULL) console.log("   ", row.name, "::", row.summary, "::", row.image_url);
}
