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
const api = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const slugs = [
  "dumboy-liberia","okpeye-nigeria","moul-south-sudan","kontonmire-cocoyam-fufu-ghana",
  "fruta-pão-assada-sao-tome-and-principe","swazi-emasi-etinkhobe","chapati-with-kidney-bean-stew",
];
const rec = await fetch(
  `${api}/rest/v1/recipes?select=id,slug,ingredients&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
const recipes = await rec.json();
for (const r of recipes) {
  const ri = await fetch(
    `${api}/rest/v1/recipe_ingredients?select=id,sort_order,display_text&recipe_id=eq.${r.id}`,
    { headers }
  );
  const rows = await ri.json();
  console.log(r.slug, "json", Array.isArray(r.ingredients) ? r.ingredients.length : r.ingredients, "ri", rows.length);
}
