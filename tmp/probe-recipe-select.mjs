import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const keys = {
  secret: env.SUPABASE_SECRET_KEY,
  publishable: env.VITE_SUPABASE_PUBLISHABLE_KEY,
};
const selects = [
  "id,slug,name",
  "id,slug,history,difficulty,safety_notes,content_rights_status",
  "id,slug,name,dish_id,summary,brief_description,history,local_names,difficulty,safety_notes,country,image_url,prep_time,prep_time_minutes,cook_time,cook_time_minutes,servings,ingredients,steps,cuisine_type,category,calories,protein,carbs,fats,tags,dietary_tags,occasion_tags,updated_at,created_at,is_african,continent,status,noindex,content_rights_status,dishes(original_name_native,phonetic_spelling,primary_tribe_ethnicity)",
];
for (const [label, key] of Object.entries(keys)) {
  for (const select of selects) {
    const res = await fetch(
      `${url}/rest/v1/recipes?select=${encodeURIComponent(select)}&status=eq.published&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    const text = await res.text();
    console.log(label, res.status, select.slice(0, 40), text.slice(0, 180));
  }
}
