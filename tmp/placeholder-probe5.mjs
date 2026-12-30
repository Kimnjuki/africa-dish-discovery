import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const get = async (p) => (await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
const rows = await get("recipes?select=id,slug,dish_id&slug=in.(kaak-warka,mbesses,zlabia,mbakbka,mofletta,black-tahina,sfinz,cassava-leaves-uganda)");
for (const d of await get(`dishes?select=*&id=in.(${rows.map((r) => r.dish_id).filter(Boolean).join(",")})`)) console.log(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null))).slice(0, 700));
const z = rows.find((r) => r.slug === "zlabia");
console.log("RI sample", JSON.stringify(await get(`recipe_ingredients?select=*&recipe_id=eq.${z.id}&limit=1`)));
const want = ["semolina", "butter", "orange blossom", "honey", "flour", "yeast", "almond", "icing sugar", "powdered sugar", "rose water", "lamb", "onion", "garlic", "tomato paste", "chickpea", "pasta", "turmeric", "caraway", "coriander", "paprika", "chil", "corn", "saffron", "lemon", "black sesame", "cassava", "groundnut", "peanut", "sunflower", "vegetable oil", "sesame oil", "cumin", "water", "salt", "sugar", "tomato", "olive oil", "neutral oil"];
for (const w of want) {
  const f = await get(`ingredients?select=name&name=ilike.*${encodeURIComponent(w)}*&limit=60`);
  console.log(w, "→", f.map((x) => x.name).sort((a, b) => a.length - b.length).slice(0, 9).join(" ; "));
}
console.log("loser/winner", JSON.stringify(await get("recipes?select=slug,status,noindex,country,content_rights_status&slug=in.(boo-stew-uganda,malewa-smoked-bamboo-uganda,luwombo-uganda,matoke-uganda,skoudehkaris-djiboutien-spiced,cachupa)")));
