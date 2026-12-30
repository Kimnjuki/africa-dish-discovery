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
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};
const recipes = await fetch(`${api}/rest/v1/recipes?select=id&slug=eq.okpeye-nigeria`, { headers }).then((r) => r.json());
const recipe = recipes[0];
const existing = await fetch(
  `${api}/rest/v1/recipe_ingredients?select=ingredient_id,sort_order,display_text&recipe_id=eq.${recipe.id}&order=sort_order.asc`,
  { headers }
).then((r) => r.json());
console.log(existing);
const mesquite = "1473519c-dfc2-4ab8-8641-5976e0fe0c73";
if (!existing.some((r) => r.ingredient_id === mesquite)) {
  const sort = Math.max(0, ...existing.map((r) => r.sort_order || 0)) + 1;
  const res = await fetch(`${api}/rest/v1/recipe_ingredients`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      recipe_id: recipe.id,
      ingredient_id: mesquite,
      quantity: "1",
      unit: "kg",
      is_optional: false,
      display_text: "1 kg dried African mesquite seeds",
      sort_order: sort,
      source: "gsc-schema-repair",
      review_status: "proposed",
    }),
  });
  console.log("insert", res.status, await res.text());
}
const ready = await fetch(`${api}/rest/v1/recipe_publish_readiness?select=slug,blockers&slug=eq.okpeye-nigeria`, { headers }).then((r) => r.json());
console.log(ready);
