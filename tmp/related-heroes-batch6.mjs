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

const slugs = [
  "chigumu-malawi",
  "mutsine-zimbabwe",
  "moroho-oa-lesotho-lesotho",
  "bohobe-ba-poone-lesotho",
  "isijingi-south-africa",
  "abele-sierra-leone",
  "likhobe-lesotho",
  "umfino-south-africa",
  "nkhwani-malawi",
  "nsima-malawi",
  "pumpkin-porridge-south-africa",
  "motoho-lesotho",
  "pap-south-africa",
];

const current = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 220) AS summary, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug = ANY($1::text[])
       OR name ILIKE ANY(ARRAY['%chigumu%','%mutsine%','%moroho%','%isijingi%','%bohobe%','%abele%','%nkhwani%','%nkhwan%','%pumpkin porridge%','%mealie%','%cassava leaf%','%potato leaf%','%likhobe%','%thelele%','%blackjack%','%wild spinach%','%motoho%'])
     )
   ORDER BY country, slug`,
  [slugs]
);

const census = await c.query(`
  SELECT
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false)::int AS published,
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false AND image_url ILIKE '%images.unsplash.com%')::int AS unsplash_heroes
  FROM recipes
`);

await c.end();
const out = { census: census.rows[0], related: current.rows };
writeFileSync("output/related-heroes-batch6.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
