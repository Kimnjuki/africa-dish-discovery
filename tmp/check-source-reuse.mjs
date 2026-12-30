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
const sources = [
  "Koba cuit", "Koba.jpg", "Samosa 4", "Samosa_4", "Ethiopian Sambusa", "Akamu.jpg",
  "Koko", "Coconut rice with boiled fish", "Sorghum and wheat porr", "Sorghum Porridge",
  "Oha soup and swallow", "Banga Soup", "Palm nut soup", "Bogobe jwa Ting",
  "Ogi;Pap", "Samosa",
];
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
for (const s of sources) {
  const r = await c.query(
    `SELECT slug, image_url FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND image_url ILIKE $1`,
    [`%${s.replace(/ /g, "%")}%`]
  );
  console.log(JSON.stringify({ source: s, hits: r.rows }));
}
await c.end();
