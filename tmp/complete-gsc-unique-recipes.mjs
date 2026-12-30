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
  Prefer: "return=representation",
};

async function get(path) {
  const res = await fetch(`${api}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res.json();
}
async function patch(path, body) {
  const res = await fetch(`${api}/rest/v1/${path}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} ${res.status} ${await res.text()}`);
  return res.json();
}
async function upsertIngredients(rows) {
  const res = await fetch(`${api}/rest/v1/recipe_ingredients?on_conflict=recipe_id,ingredient_id`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`ri upsert ${res.status} ${await res.text()}`);
}

const ingredientNeedles = [
  "cassava", "water", "salt", "cocoyam", "taro", "milk", "yogurt",
  "mesquite", "pumpkin", "breadfruit",
];
const ingredients = await get(
  `ingredients?select=id,name,slug&or=(${ingredientNeedles.map((n) => `name.ilike.*${n}*`).join(",")})&limit=100`
);
console.log("ingredients", ingredients.map((i) => `${i.slug || ""}:${i.name}`).join(" | "));

function findIng(...names) {
  const lower = names.map((n) => n.toLowerCase());
  return ingredients.find((i) => lower.some((n) => String(i.name).toLowerCase().includes(n) || String(i.slug || "").includes(n)));
}

const recipes = await get(
  "recipes?select=id,slug,ingredients,steps,country_id,country&slug=in.(dumboy-liberia,okpeye-nigeria,moul-south-sudan,kontonmire-cocoyam-fufu-ghana,swazi-emasi-etinkhobe,chapati-with-kidney-bean-stew,fruta-p%C3%A3o-assada-sao-tome-and-principe)"
);

const completions = {
  "dumboy-liberia": [
    { name: "fresh cassava", display: "1 kg fresh cassava", quantity: 1, unit: "kg" },
    { name: "water", display: "Water, as needed", quantity: 1, unit: "l" },
    { name: "salt", display: "Salt, to taste", quantity: 1, unit: "pinch" },
  ],
  "kontonmire-cocoyam-fufu-ghana": [
    { name: "cocoyam", display: "1 kg cocoyam", quantity: 1, unit: "kg" },
    { name: "water", display: "Water, as needed", quantity: 1, unit: "l" },
    { name: "salt", display: "Salt, to taste", quantity: 1, unit: "pinch" },
  ],
  "moul-south-sudan": [
    { name: "milk", display: "2 litres fresh cow's milk", quantity: 2, unit: "l" },
    { name: "yogurt", display: "2 tablespoons moul or plain yogurt starter", quantity: 2, unit: "tbsp" },
    { name: "salt", display: "Pinch of salt, optional", quantity: 1, unit: "pinch" },
  ],
  "okpeye-nigeria": [
    { name: "mesquite", display: "African mesquite seeds (Prosopis africana)", quantity: 1, unit: "kg" },
    { name: "water", display: "Clean water, for soaking and boiling", quantity: 1, unit: "l" },
    { name: "salt", display: "Salt, optional for storage", quantity: 1, unit: "pinch" },
  ],
};

for (const recipe of recipes) {
  if (recipe.slug === "swazi-emasi-etinkhobe" || recipe.slug === "chapati-with-kidney-bean-stew") {
    await patch(`recipes?id=eq.${recipe.id}`, { is_african: true, continent: "Africa", noindex: false });
    console.log("flagged african", recipe.slug);
  }
  const extra = completions[recipe.slug];
  if (!extra) continue;
  await patch(`recipes?id=eq.${recipe.id}`, {
    ingredients: extra.map((row) => ({
      name: row.name,
      display: row.display,
      quantity: row.quantity,
      unit: row.unit,
      optional: false,
    })),
  });
  const rows = [];
  extra.forEach((row, idx) => {
    const hit =
      findIng(row.name) ||
      (row.name === "cocoyam" ? findIng("taro", "cocoyam") : null) ||
      (row.name === "mesquite" ? findIng("mesquite", "prosopis") : null) ||
      findIng("salt");
    if (!hit) {
      console.warn("no ingredient id for", row.name);
      return;
    }
    rows.push({
      recipe_id: recipe.id,
      ingredient_id: hit.id,
      quantity: row.quantity,
      unit: row.unit,
      is_optional: false,
      display_text: row.display,
      sort_order: idx + 1,
      source: "gsc-schema-repair",
      review_status: "proposed",
    });
  });
  if (rows.length) {
    try {
      await upsertIngredients(rows);
    } catch (err) {
      console.warn(String(err.message || err));
    }
  }
  console.log("completed", recipe.slug, "rows", rows.length);
}
