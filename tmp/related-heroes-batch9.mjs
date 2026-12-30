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
  "calulu-de-peixe-santomense-sao-tome-and-principe",
  "mogodu-south-africa",
  "legwinya-la-moroko-botswana",
  "ting-south-africa",
  "caril-de-caracois-mozambique",
  "slaai-eswatini",
  "chitumbuwa-chabufumu-zambia",
  "smiley-namibia",
  "sesotho-ginger-beer-lesotho",
  "braai-south-africa",
  "munkoyo-drink-zambia",
  "sishwala-eswatini",
  "gateau-patate-mauritius",
];
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 180) AS summary, image_url
   FROM recipes WHERE status='published' AND COALESCE(noindex,false)=false AND slug = ANY($1::text[])
   ORDER BY slug`,
  [slugs]
);
await c.end();
writeFileSync("output/related-heroes-batch9.json", JSON.stringify(r.rows, null, 2));
console.log(JSON.stringify(r.rows, null, 2));
