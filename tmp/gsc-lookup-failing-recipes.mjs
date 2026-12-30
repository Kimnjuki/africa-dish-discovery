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

const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const slugs = [
  "chimodho-zimbabwe","chimodzi-zimbabwe","isombe-rwanda-drc","isombe-rwanda",
  "dumboy-liberia","okpeye-nigeria","obushera-uganda","bushera-uganda",
  "obe-ata-nigerian-red-stew","obe-ata-nigeria","chambo-ya-kuuka-malawi","chambo-malawi",
  "luwombo-steamed-uganda","luwombo-uganda","chapati-with-kidney-bean-stew","chapati",
  "chapati-uganda","matooke-groundnut-sauce-uganda","matoke-uganda",
  "dholl-puri-cari-gros-pois-mauritius","dholl-puri-mauritius","moul-south-sudan",
  "botswana-seswaa-botswana","seswaa-botswana","palava-sauce-liberia-ghana","palava-sauce-liberia",
  "firfir-chechebsa-ethiopia-eritrea","firfir-ethiopia","matoke-ugandan-banana-stew-uganda",
  "matoke-banana-stew-uganda","luwombo-steamed-in-banana-leaves-uganda",
  "dholl-puri-with-cari-gros-pois-mauritius","fruta-pao-assada-sao-tome-and-principe",
  "fruta-pão-assada-sao-tome-and-principe","swazi-emasi-etinkhobe-soured-milk-with-pumpkin-eswatini",
  "date-chutney-egypt-mina","date-chutney","harissa-ratatouille-egypt-mina","harissa-ratatouille",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce",
  "kontonmire-cocoyam-fufu-ghana","kontomire-cocoyam-fufu-ghana","kontomire-stew-ghana",
  "om-ali","salata-baladi","classic-beef-hawawshi",
];

const exact = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,country,status,noindex,image_url,ingredients,steps,brief_description&slug=in.(${slugs.map(encodeURIComponent).join(",")})`,
  { headers }
);
if (!exact.ok) {
  console.error("exact", exact.status, await exact.text());
  process.exit(1);
}
const rows = await exact.json();
const found = new Set(rows.map((r) => r.slug));
console.log("EXACT", JSON.stringify(rows.map((r) => ({
  slug: r.slug,
  name: r.name,
  country: r.country,
  status: r.status,
  noindex: r.noindex,
  hasImage: Boolean(r.image_url),
  ingredients: Array.isArray(r.ingredients) ? r.ingredients.length : typeof r.ingredients,
  steps: Array.isArray(r.steps) ? r.steps.length : typeof r.steps,
  descLen: String(r.brief_description || "").length,
})), null, 2));
console.log("MISSING", slugs.filter((s) => !found.has(s)));

const likes = [
  "dumboy","okpeye","moul","emasi","etinkhobe","fruta","date-chutney",
  "harissa-ratatouille","beef-tenderloin","cocoyam-fufu","seswaa","palava","kidney",
];
for (const q of likes) {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=slug,name,country,status,noindex&or=(slug.ilike.*${encodeURIComponent(q)}*,name.ilike.*${encodeURIComponent(q)}*)&limit=25`,
    { headers }
  );
  const data = await res.json();
  console.log("LIKE", q, JSON.stringify(data));
}
