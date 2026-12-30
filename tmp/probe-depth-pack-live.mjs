import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const pack = JSON.parse(readFileSync("data/thin-hub-depth-pack.json", "utf8"));
const slugs = pack.recipes.map((r) => r.slug);
const countries = [...new Set(pack.recipes.map((r) => r.country))];

const existing = await c.query(
  `SELECT slug, name, country, status, noindex FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);
const published = await c.query(
  `SELECT slug, name, country FROM recipes
   WHERE country = ANY($1::text[]) AND status='published' AND coalesce(noindex,false)=false
   ORDER BY country, name`,
  [countries]
);

const remap = {
  sorrel: "Ngai Ngai leaves",
  termite: "clean and washed white ants",
  "salted fish": "salted fish",
  "dried fish": "dried fish",
  "cassava flour": "cassava flour",
  "pumpkin seeds": "pumpkin seeds",
  "green banana": "green banana",
  cowpea: "cowpea",
  "peanut butter": "peanut butter",
  "maize flour": "maize flour",
  "wheat flour": "wheat flour",
  "coconut milk": "coconut milk",
  "palm oil": "palm oil",
  "vegetable oil": "vegetable oil",
  "tomato paste": "tomato paste",
  groundnut: "groundnut",
};

const iso = {
  Gabon: "GA",
  "Republic of the Congo": "CG",
  Tanzania: "TZ",
  Uganda: "UG",
};

const unresolved = [];
const resolved = [];
for (const rec of pack.recipes) {
  for (const ing of rec.ingredients) {
    const lookup = remap[ing.name] || ing.name;
    const r = await c.query(
      `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
      [lookup, iso[rec.country]]
    );
    const row = {
      slug: rec.slug,
      name: ing.name,
      lookup,
      id: r.rows[0]?.ingredient_id || null,
      score: r.rows[0]?.score || null,
      via: r.rows[0]?.via || null,
    };
    resolved.push(row);
    if (!row.id) unresolved.push(row);
  }
}

const skipSlugs = [
  "ifisashi-peanut-greens-zambia","achu-soup-cameroon","matooke-groundnut-sauce-uganda",
  "isombe-rwanda-drc","fish-curry-east-africa","laoka-madagascar","maharage-ya-nazi-tanzania",
  "malewa-uganda","muriwo-unedovi-zimbabwe","kaimati-mahamri-breakfast-kenya-tanzania",
  "pepesup-equatorial-guinea","koki-cameroon","chere-gambia","xima-mozambique-staple",
  "masa-waina-nigeria-north","cassava-leaf-stew-central-africa","ndiwo-ya-khwanya-malawi",
  "obushera-uganda","saka-saka-ya-congo","matapa-mozambique","zrig-bidhan-mauritania",
  "bitterleaf-soup-cameroon","chimodho-zimbabwe","spinach-stew-car","banku-gh",
  "chambo-ya-kuuka-malawi","dholl-puri-cari-gros-pois-mauritius","millet-porridge-horn-africa",
  "moimoi-pap-ng","mopane-worms-zimbabwe","wali-na-maharage-ya-nazi",
];
const skipRows = await c.query(
  `SELECT slug, name, country, status, noindex FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [skipSlugs]
);

const repairs = await c.query(
  `SELECT slug, name, country, image_url FROM recipes WHERE slug = ANY($1::text[])`,
  [[
    "bush-meat-stew-gabon","coconut-bean-soup-tanzania","flan-de-coco-gabon",
    "luwombo-nsenene-uganda","malewa-smoked-bamboo-uganda","mchuzi-wa-samaki-tanzania",
    "nsenene-uganda","poulet-moambe-congo","queen-cake-uganda","rolex-uganda",
    "saka-saka-congo","ugandan-milk-liver-uganda","uji-tanzania",
  ]]
);

const out = {
  existing: existing.rows,
  nameCollisions: pack.recipes
    .map((rec) => {
      const hits = published.rows.filter(
        (p) =>
          p.country === rec.country &&
          p.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() ===
            rec.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
      );
      return hits.length ? { slug: rec.slug, name: rec.name, country: rec.country, hits } : null;
    })
    .filter(Boolean),
  publishedByCountry: Object.fromEntries(
    countries.map((country) => [
      country,
      published.rows.filter((p) => p.country === country).map((p) => `${p.slug}|${p.name}`),
    ])
  ),
  unresolved,
  resolvedCount: resolved.filter((r) => r.id).length,
  skipRows: skipRows.rows,
  repairs: repairs.rows,
};
writeFileSync("output/depth-pack-live-probe.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  existing: out.existing,
  nameCollisions: out.nameCollisions,
  unresolved: out.unresolved,
  resolvedCount: out.resolvedCount,
  skipStillDraft: out.skipRows.filter((r) => r.status !== "published").length,
  skipPublished: out.skipRows.filter((r) => r.status === "published").map((r) => r.slug),
  repairs: out.repairs.map((r) => ({ slug: r.slug, host: (() => { try { return new URL(r.image_url).host; } catch { return r.image_url; } })(), image: r.image_url })),
}, null, 2));
await c.end();
