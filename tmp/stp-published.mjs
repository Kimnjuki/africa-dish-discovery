import { readFileSync } from "node:fs";
import pg from "pg";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(`
  select slug, name, status from recipes
  where country ilike '%tome%' or country ilike '%tomé%'
  order by status, slug
`);
const grape = await client.query(
  `select slug, status, country, is_african, continent from recipes where slug = 'stuffed-grape-leaves-sy'`
);
await client.end();
console.log(rows.filter((r) => r.status === "published").map((r) => r.slug));
console.log("drafts", rows.filter((r) => r.status !== "published").map((r) => r.slug));
console.log("grape", grape.rows);
