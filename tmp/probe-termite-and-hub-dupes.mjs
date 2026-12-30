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

const ings = await c.query(`
  SELECT id, name FROM ingredients
  WHERE name ILIKE '%termite%' OR name ILIKE '%ngumbi%' OR name ILIKE '%nswa%'
     OR name ILIKE '%white ant%' OR name ILIKE '%flying ant%' OR name ILIKE '%tsunami%'
     OR name ILIKE '%ngai%' OR name ILIKE '%sorrel%' OR name ILIKE '%hibiscus%'
  ORDER BY name
`);
const aliases = await c.query(`
  SELECT alias, ingredient_id FROM ingredient_aliases
  WHERE alias ILIKE '%termite%' OR alias ILIKE '%ngumbi%' OR alias ILIKE '%nswa%'
     OR alias ILIKE '%sorrel%' OR alias ILIKE '%ngai%' OR alias ILIKE '%oseille%'
  ORDER BY alias
  LIMIT 50
`).catch((e) => ({ rows: [{ error: e.message }] }));

const names = [
  "Ngai Ngai leaves",
  "Ngai Ngai",
  "hibiscus leaves",
  "nsenene",
  "Nsenene (grasshoppers)",
  "ngumbi",
  "flying ants",
  "white ants",
];
const resolved = [];
for (const name of names) {
  for (const cc of ["CG", "UG"]) {
    const r = await c.query(
      `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
      [name, cc]
    );
    resolved.push({ name, cc, ...(r.rows[0] || { ingredient_id: null }) });
  }
}

const namesWanted = [
  "Capitaine Braisé", "Sauce Arachide", "Bouillon de Poisson", "Sauce Gombo",
  "Brochettes de Boeuf", "Banane Pilée", "Makayabu", "Ngai-Ngai", "Mbika",
  "Fufu de Manioc", "Poulet Braisé", "Ugali", "Mandazi", "Mtori", "Makande",
  "Dagaa wa Nazi", "Mchicha wa Nazi", "Ndizi Kaanga", "Supu ya Nyama",
  "Mukene", "Kabalagala", "Ggobe", "Nswa", "Gonja", "Chapati",
];
const hits = await c.query(
  `SELECT slug, name, country, status, noindex
   FROM recipes
   WHERE country IN ('Gabon','Republic of the Congo','Tanzania','Uganda')
     AND (
       name ILIKE ANY($1::text[])
       OR slug ILIKE ANY($2::text[])
     )
   ORDER BY country, name`,
  [
    namesWanted.map((n) => n),
    [
      "%ugali%", "%mandazi%", "%chapati%", "%gonja%", "%mtori%", "%makande%",
      "%dagaa%", "%mchicha%", "%mukene%", "%nsenene%", "%nswa%", "%kabalagala%",
      "%ggobe%", "%makayabu%", "%ngai%", "%mbika%", "%fufu%", "%poulet%",
      "%capitaine%", "%arachide%", "%gombo%", "%brochette%", "%banane%",
    ],
  ]
);

const aliasCols = await c.query(`
  SELECT column_name, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='ingredient_aliases'
  ORDER BY ordinal_position
`);

writeFileSync(
  "output/termite-hub-dupes.json",
  JSON.stringify({ ings: ings.rows, aliases: aliases.rows, resolved, hits: hits.rows, aliasCols: aliasCols.rows }, null, 2)
);
console.log(JSON.stringify({ ings: ings.rows, aliases: aliases.rows, resolved, hits: hits.rows, aliasCols: aliasCols.rows }, null, 2));
await c.end();
