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

const slugs = [
  "bouyon-bred-seychelles","nkwobi-nigeria","chigumu-malawi","delelele-botswana",
  "caril-de-mandioca-mozambique","mupunga-unedovi-zimbabwe","atoupkou-c-te-d-ivoire",
  "millet-beer-burkina-faso","tihlo-eritrea","arroz-com-feijão-de-oleo-de-palma-angola",
  "umfino-south-africa","abele-sierra-leone","koba-akondro-madagascar","likhobe-lesotho",
  "cabidela-de-galinha-angola","isijingi-south-africa","koko-porridge-nigeria-nigeria",
  "muboora-zimbabwe","ngoana-lesotho","ugali-na-samaki","mofo-anana-madagascar",
  "denningvleis-south-africa","mhandire-zimbabwe","likahare-lesotho","sambos-madagascar",
  "mazondo-zimbabwe","salad-palmis-seychelles","caril-de-caracois-mozambique",
  "lengangale-botswana","oha-seed-sauce-nigeria","bohobe-ba-poone-lesotho",
  "doce-de-ginguba-angola","matapa-guinea-bissau","moambe-chicken-drc","mutsine-zimbabwe",
  "waterblommetjiebredie-south-africa","assidat-zgougou","delele-zambia",
  "hoenderpastei-south-africa","feijão-com-oleo-de-palma-angola","moroho-oa-lesotho-lesotho",
  "frikkadel-south-africa","khobwe-malawi","mtsolola-mwana-comoros","frango-a-cafreal-mozambique",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, country, left(coalesce(summary, ''), 240) AS summary
   FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
const { rows: fufu } = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status='published' AND COALESCE(noindex,false)=false
     AND (image_url ILIKE '%fufu%' OR image_url ILIKE '%moambe%' OR image_url ILIKE '%samosa%'
          OR image_url ILIKE '%chicken%20pie%' OR image_url ILIKE '%cassava%20boiled%'
          OR image_url ILIKE '%okro%' OR image_url ILIKE '%okra%20soup%'
          OR image_url ILIKE '%poulet%20braise%' OR image_url ILIKE '%african%20spinach%')`
);
await c.end();
writeFileSync("output/mismatch-summaries.json", JSON.stringify({ rows, fufu }, null, 2));
console.log(JSON.stringify({ count: rows.length, fufu, sample: rows.slice(0, 5) }, null, 2));
