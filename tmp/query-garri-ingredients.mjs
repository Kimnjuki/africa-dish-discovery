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
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const recipeRes = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,ingredients&slug=eq.garri-nigeria`,
  { headers }
);
const recipes = await recipeRes.json();
console.log("recipe", recipeRes.status, JSON.stringify(recipes?.[0]?.ingredients ?? recipes, null, 2));

const id = recipes?.[0]?.id;
if (id) {
  const ingRes = await fetch(
    `${url}/rest/v1/recipe_ingredients?select=raw_text,display_text,quantity,unit,unit_normalized,quantity_numeric,parse_confidence,sort_order,resolution_status&recipe_id=eq.${id}&order=sort_order.asc`,
    { headers }
  );
  const ings = await ingRes.json();
  console.log("recipe_ingredients", ingRes.status, JSON.stringify(ings, null, 2));
}

const colRes = await fetch(
  `${url}/rest/v1/collections?select=slug,title,intro,is_active,min_recipes&is_active=eq.true&order=title.asc`,
  { headers }
);
console.log("collections", colRes.status, JSON.stringify(await colRes.json(), null, 2));
