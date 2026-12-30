import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" };
const get = async (p) => { const r = await fetch(`${url}/rest/v1/${p}`, { headers }); return { s: r.status, n: r.headers.get("content-range"), j: await r.json() }; };
const rewrite = ["kaak-warka", "mbesses", "zlabia", "mbakbka", "mofletta", "black-tahina", "sfinz", "cassava-leaves-uganda"];
const dec27 = ["boo-stew-uganda", "chakery-senegal", "shiro-wat-ethiopia", "areesh-cheese-with-nigella", "tsebhi-derho-eritrea", "ifisashi-zambia", "chakchouka-algeria", "sambusa", "sayadeya-rice"];
const rows = (await get(`recipes?select=id,slug,country,country_id,region_id,geo_scope,cuisine_type,tags,dish_id,ingredients,steps&slug=in.(${[...rewrite, ...dec27].join(",")})`)).j;
for (const t of ["recipe_steps", "recipe_ingredients"]) {
  const r = await get(`${t}?select=*&recipe_id=in.(${rows.map((x) => x.id).join(",")})`);
  console.log(`== ${t}`, r.s, r.n);
  if (Array.isArray(r.j)) {
    console.log("columns", Object.keys(r.j[0] || {}).join(", "));
    for (const x of rows) {
      const mine = r.j.filter((y) => y.recipe_id === x.id);
      const src = t === "recipe_steps" ? x.steps : x.ingredients;
      console.log(`  ${x.slug}: rows ${mine.length}, json ${src?.length}`, mine.slice(0, 2).map((m) => JSON.stringify(m.instruction || m.text || m.raw_text || m.display || m.original_text || m).slice(0, 90)).join(" | "));
    }
  } else console.log(r.j);
}
for (const x of rows.filter((x) => rewrite.includes(x.slug))) console.log(x.slug, x.country, x.country_id, x.region_id, x.geo_scope, x.cuisine_type, JSON.stringify(x.tags));
for (const c of ["Algeria", "Libya", "Morocco"]) {
  const r = (await get(`recipes?select=country_id,region_id,cuisine_type&status=eq.published&country=eq.${c}`)).j;
  const tally = {};
  for (const x of r) { const k = [x.country_id, x.region_id, x.cuisine_type].join("|"); tally[k] = (tally[k] || 0) + 1; }
  console.log(c, Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4));
}
const all = (await get("recipes?select=allergen_tags,dietary_tags&status=eq.published&limit=1000")).j;
for (const k of ["allergen_tags", "dietary_tags"]) { const t = {}; for (const x of all) for (const v of x[k] || []) t[v] = (t[v] || 0) + 1; console.log(k, t); }
