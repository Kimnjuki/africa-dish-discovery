import { readFileSync } from "node:fs";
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

const slugs = [
  "delele-zambia",
  "delelele-botswana",
  "millet-beer-burkina-faso",
  "sambos-madagascar",
  "hoenderpastei-south-africa",
  "caril-de-mandioca-mozambique",
  "moambe-chicken-drc",
  "frikkadel-south-africa",
  "doce-de-ginguba-angola",
  "likahare-lesotho",
  "arroz-com-feijão-de-oleo-de-palma-angola",
  "fufu-drc",
  "garri-nigeria",
  "kachumbari-yaku-malawi-malawi",
  "nthochi-bread-zimbabwe",
  "zambezi-bream-namibia",
  "saka-saka-madagascar",
  "koko-millet-porridge-ghana",
  "nkwobi-nigeria",
  "ugali-na-samaki",
  "cabidela-de-galinha-angola",
  "tihlo-eritrea",
  "muboora-zimbabwe",
  "mupunga-unedovi-zimbabwe",
  "feijão-com-oleo-de-palma-angola",
  "assidat-zgougou",
  "mazondo-zimbabwe",
  "frango-a-cafreal-mozambique",
  "khobwe-malawi",
  "mhandire-zimbabwe",
  "mofo-anana-madagascar",
  "lengangale-botswana",
  "matapa-guinea-bissau",
  "salad-palmis-seychelles",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const rows = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 160) AS summary, image_url
   FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
const used = await c.query(
  `SELECT slug, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       image_url ILIKE '%Nkwobi%'
       OR image_url ILIKE '%Ugali%'
       OR image_url ILIKE '%Cabidela%'
       OR image_url ILIKE '%Tihlo%'
       OR image_url ILIKE '%Muboora%'
       OR image_url ILIKE '%palma%'
       OR image_url ILIKE '%zgougou%'
       OR image_url ILIKE '%mazondo%'
       OR image_url ILIKE '%cafreal%'
       OR image_url ILIKE '%cowpea%'
       OR image_url ILIKE '%peanut%'
       OR image_url ILIKE '%pakora%'
       OR image_url ILIKE '%muraba%'
       OR image_url ILIKE '%matapa%'
       OR image_url ILIKE '%palm%heart%'
       OR image_url ILIKE '%palmito%'
       OR image_url ILIKE '%relevance/nkwobi%'
       OR image_url ILIKE '%relevance/ugali-na-samaki%'
     )
   ORDER BY slug`
);
const census = await c.query(`
  SELECT
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false)::int AS published,
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false AND image_url ILIKE '%images.unsplash.com%')::int AS unsplash_heroes
  FROM recipes
`);
await c.end();
console.log(JSON.stringify({ census: census.rows[0], recipes: rows.rows, related_used: used.rows }, null, 2));
