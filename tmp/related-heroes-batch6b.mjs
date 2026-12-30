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

const rows = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 180) AS summary, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       name ILIKE ANY(ARRAY['%malenge%','%isidudu%','%isijingi%','%umxhanxa%','%nhopi%','%saka%','%cassava leaf%','%potato leaf%','%mealie bread%','%mielie%','%moroho%','%morogo%','%nsima%','%motoho%','%papa%','%rape%','%pumpkin porridge%','%mutsine%','%blackjack%'])
       OR slug ILIKE ANY(ARRAY['%malenge%','%isidudu%','%saka%','%cassava-leaf%','%potato-leaf%','%mielie%','%mealie%','%nsima%','%motoho%','%papa-le%'])
     )
   ORDER BY country, slug`
);
await c.end();
writeFileSync("output/related-heroes-batch6b.json", JSON.stringify(rows.rows, null, 2));
console.log(JSON.stringify(rows.rows, null, 2));
