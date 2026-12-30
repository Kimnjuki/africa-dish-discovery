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
  "mokopu-salad-lesotho",
  "kari-zourit-seychelles",
  "sopa-de-pescado-bata-equatorial-guinea",
  "catatos-angola",
  "mataba-comoros",
  "dambou-niger",
  "egyptian-lentil-soup",
  "egyptian-spinach-stew",
  "egyptian-goulash-sweet",
  "djenkoum-benin",
  "boulou",
  "mbesses",
  "mofo-gasy-madagascar",
  "nsafufuo-ghana",
  "sauce-darachide-fon-benin",
  "fakoye-mali",
  "superkanja",
  "bouillie-chad",
  "tuwo-masara-nigeria",
  "gafanhotos-de-palmeira-angola",
  "pickled-fish-south-africa",
  "pir-o-cape-verde",
  "shiro-eritrean-chickpea",
  "umm-ali-sudani-sudan",
  "xima-mozambique",
];
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, country, summary FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
await c.end();
writeFileSync("output/fragile-recipe-copy.json", JSON.stringify(rows, null, 2));
console.log(JSON.stringify(rows, null, 2));
