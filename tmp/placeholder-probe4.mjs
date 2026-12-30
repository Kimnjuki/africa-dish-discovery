import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const get = async (p) => (await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
const rewrite = ["kaak-warka", "mbesses", "zlabia", "mbakbka", "mofletta", "black-tahina", "sfinz", "cassava-leaves-uganda"];
const rows = await get(`recipes?select=*&slug=in.(${rewrite.join(",")})`);
for (const r of rows) {
  const o = Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null && !["ingredients", "steps", "search_vector", "fts", "embedding"].includes(k) && !(Array.isArray(v) && !v.length)));
  console.log(`\n### ${r.slug}`); console.log(JSON.stringify(o).slice(0, 2600));
}
const ex = rows.find((r) => r.slug === "zlabia");
console.log("\nrecipe_ingredients sample", JSON.stringify((await get(`recipe_ingredients?select=*&recipe_id=eq.${ex.id}&limit=2`)), null, 0));
const api = await get("");
for (const t of ["recipe_ingredients", "recipe_steps"]) console.log(t, "required:", api.definitions?.[t]?.required);
console.log("ingredients cols", Object.keys(api.definitions?.ingredients?.properties || {}).join(", "));
const names = ["flour", "semolina", "butter", "honey", "sugar", "icing sugar", "powdered sugar", "salt", "yeast", "water", "warm water", "oil", "vegetable oil", "almonds", "orange blossom water", "rose water", "cornstarch", "corn starch", "saffron", "turmeric", "lemon", "lemon juice", "eggs", "egg", "lamb", "onion", "garlic", "tomato paste", "chickpeas", "pasta", "caraway", "coriander", "chili", "green chili", "harissa", "black sesame seeds", "sesame seeds", "cassava leaves", "groundnut paste", "tomatoes", "tomato", "ice water", "date syrup", "paprika", "cumin"];
const found = await get(`ingredients?select=id,name&name=in.(${names.map((n) => `"${n}"`).join(",")})`);
console.log("ingredients matched", found.length ?? found, JSON.stringify((found.map?.((f) => f.name)) || ""));
console.log("likely twins", JSON.stringify((await get(`recipes?select=slug,country,status,noindex&or=(slug.ilike.*zlabia*,slug.ilike.*zalabia*,slug.ilike.*sfenj*,slug.ilike.*sfinz*,slug.ilike.*mtekba*,slug.ilike.*besses*,slug.ilike.*mbakb*,slug.ilike.*isombe*,slug.ilike.*sombe*,slug.ilike.*cassava-lea*,slug.ilike.*mouflet*,slug.ilike.*mofl*,slug.ilike.*tahina*,slug.ilike.*kaak*)`))));
