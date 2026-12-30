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

async function get(path) {
  const res = await fetch(`${api}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const recipes = await get(
  "recipes?select=id,slug,ingredients&slug=in.(dumboy-liberia,okpeye-nigeria,moul-south-sudan,kontonmire-cocoyam-fufu-ghana)"
);
const ings = await get("ingredients?select=id,name,slug&slug=in.(cassava,water,salt,cocoyam,milk,yogurt,pumpkin)");
const bySlug = Object.fromEntries(ings.map((i) => [i.slug, i]));
console.log("ing ids", Object.keys(bySlug));

const wanted = {
  "dumboy-liberia": ["cassava", "water", "salt"],
  "kontonmire-cocoyam-fufu-ghana": ["cocoyam", "water", "salt"],
  "moul-south-sudan": ["milk", "yogurt", "salt"],
  "okpeye-nigeria": ["water", "salt"],
};

for (const recipe of recipes) {
  const existing = await get(
    `recipe_ingredients?select=ingredient_id,sort_order,display_text&recipe_id=eq.${recipe.id}&order=sort_order.asc`
  );
  console.log(recipe.slug, "before", existing.length, existing);
  const have = new Set(existing.map((r) => r.ingredient_id));
  let sort = Math.max(0, ...existing.map((r) => r.sort_order || 0));
  for (const slug of wanted[recipe.slug] || []) {
    const ing = bySlug[slug];
    if (!ing || have.has(ing.id)) continue;
    sort += 1;
    const res = await fetch(`${api}/rest/v1/recipe_ingredients`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        recipe_id: recipe.id,
        ingredient_id: ing.id,
        quantity: "1",
        unit: "piece",
        is_optional: slug === "salt",
        display_text: ing.name,
        sort_order: sort,
        source: "gsc-schema-repair",
        review_status: "proposed",
      }),
    });
    if (!res.ok) console.warn(recipe.slug, slug, await res.text());
    else have.add(ing.id);
  }
  const after = await get(
    `recipe_ingredients?select=id&recipe_id=eq.${recipe.id}`
  );
  console.log(recipe.slug, "after", after.length);
}

const ready = await get(
  "recipe_publish_readiness?select=slug,blockers&slug=in.(dumboy-liberia,okpeye-nigeria,moul-south-sudan,kontonmire-cocoyam-fufu-ghana,swazi-emasi-etinkhobe,chapati-with-kidney-bean-stew,fruta-p%C3%A3o-assada-sao-tome-and-principe)"
);
console.log(ready);
