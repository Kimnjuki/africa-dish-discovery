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
const countryCode = {
  Gabon: "GA",
  "Republic of the Congo": "CG",
  Tanzania: "TZ",
  Uganda: "UG",
};

const existing = await c.query(
  `SELECT slug, status, noindex, country, name FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);
const nameHits = await c.query(
  `SELECT slug, name, country, status, noindex
   FROM recipes
   WHERE country = ANY($1::text[])
     AND (
       name ILIKE ANY($2::text[])
     )`,
  [
    ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"],
    pack.recipes.map((r) => r.name),
  ]
);

const dishCols = await c.query(`
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='dishes'
  ORDER BY ordinal_position
`);

const uniqueIng = [
  ...new Set(pack.recipes.flatMap((r) => r.ingredients.map((i) => i.name))),
  "ngai ngai",
  "ngai-ngai",
  "oseille",
  "hibiscus leaves",
  "hibiscus leaf",
  "sorrel leaves",
  "nswa",
  "nsenene",
  "flying termites",
  "termite",
  "termites",
  "groundnut",
  "peanut",
  "water",
];
const resolved = [];
for (const recCountry of ["GA", "CG", "TZ", "UG"]) {
  for (const name of uniqueIng) {
    const r = await c.query(
      `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
      [name, recCountry]
    );
    resolved.push({
      country: recCountry,
      name,
      id: r.rows[0]?.ingredient_id || null,
      score: r.rows[0]?.score || null,
      via: r.rows[0]?.via || null,
    });
  }
}

const repairs = [
  "rolex-uganda",
  "saka-saka-congo",
  "uji-tanzania",
  "malewa-smoked-bamboo-uganda",
  "nsenene-uganda",
  "bush-meat-stew-gabon",
  "flan-de-coco-gabon",
  "poulet-moambe-congo",
  "queen-cake-uganda",
  "ugandan-milk-liver-uganda",
  "luwombo-nsenene-uganda",
  "coconut-bean-soup-tanzania",
  "mchuzi-wa-samaki-tanzania",
];
const repairRows = await c.query(
  `SELECT slug, name, country, status, noindex, image_url, summary
   FROM recipes WHERE slug = ANY($1::text[])`,
  [repairs]
);

const publishedHub = await c.query(`
  SELECT country, count(*)::int AS n
  FROM recipes
  WHERE country IN ('Gabon','Republic of the Congo','Tanzania','Uganda')
    AND status='published' AND coalesce(noindex,false)=false
  GROUP BY country
  ORDER BY country
`);

const out = {
  existing: existing.rows,
  nameHits: nameHits.rows,
  dishRequired: dishCols.rows.filter((r) => r.is_nullable === "NO"),
  dishCols: dishCols.rows.map((r) => r.column_name),
  unresolved: resolved.filter((r) => !r.id),
  resolvedSample: resolved.filter((r) =>
    ["sorrel", "termite", "nswa", "ngai ngai", "oseille", "hibiscus leaves", "water", "groundnut"].includes(r.name)
  ),
  repairRows: repairRows.rows,
  publishedHub: publishedHub.rows,
};
writeFileSync("output/apply-now-probe.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await c.end();
