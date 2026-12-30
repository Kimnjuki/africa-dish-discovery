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
  "hertzoggie-south-africa",
  "kapenta-nemuriwo-zimbabwe",
  "koliko-c-te-d-ivoire",
  "mahindi-choma-kenya",
  "ravitoto-mitsivalana-madagascar",
  "sesotho-ginger-beer-lesotho",
  "chitumbuwa-chabufumu-zambia",
  "gateau-piment-mauritius",
  "slaai-eswatini",
  "smiley-namibia",
  "sosaties-south-africa",
  "abele-sierra-leone",
  "atoupkou-c-te-d-ivoire",
  "bouyon-bred-seychelles",
  "caril-de-caracois-mozambique",
  "denningvleis-south-africa",
  "isijingi-south-africa",
  "likhobe-lesotho",
  "oha-seed-sauce-nigeria",
  "waterblommetjiebredie-south-africa",
  "thobwa-malawi",
  "papa-le-moroho-lesotho",
  "motoho-lesotho",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const r = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 180) AS summary, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND slug = ANY($1::text[])
   ORDER BY slug`,
  [slugs]
);
const hubs = await c.query(
  `SELECT country, COUNT(*)::int AS n
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND country IN ('Lesotho','Malawi','Sierra Leone','Cape Verde','Zambia','South Africa')
   GROUP BY country
   ORDER BY country`
);
await c.end();
const out = { recipes: r.rows, hubs: hubs.rows };
writeFileSync("output/related-heroes-batch8.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
