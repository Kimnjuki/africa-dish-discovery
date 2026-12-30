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
  "delele-zambia","delelele-botswana","millet-beer-burkina-faso","sambos-madagascar",
  "hoenderpastei-south-africa","caril-de-mandioca-mozambique","moambe-chicken-drc",
  "frikkadel-south-africa","doce-de-ginguba-angola","likahare-lesotho",
  "arroz-com-feijão-de-oleo-de-palma-angola","feijão-com-oleo-de-palma-angola",
];
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(`SELECT slug, image_url FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`, [slugs]);
await c.end();
console.log(JSON.stringify(rows, null, 2));
