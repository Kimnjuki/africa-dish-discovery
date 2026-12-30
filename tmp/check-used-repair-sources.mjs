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
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const needles = [
  "Cabidela",
  "Assidat",
  "Zgougou",
  "Tihlo",
  "T'ihlo",
  "Ugali_with_Tilapia",
  "Ugali with Tilapia",
  "Nkwobi",
  "Palak",
  "Pakora",
  "Cowpea",
  "groundnut",
  "Groundnut",
  "Coconut rice",
  "Samosa",
  "samosa",
  "Muboora",
  "Banga",
  "óleo de palma",
  "oleo de palma",
  "Paya",
  "matapa",
  "Matapa",
  "waterblom",
  "Waterblom",
  "cafreal",
  "Cafreal",
  "koba",
  "Koba",
  "umfino",
  "Umfino",
  "isijingi",
  "denning",
  "Denning",
  "sorghum",
  "Sorghum",
];
const { rows } = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published'
     AND (${needles.map((_, i) => `image_url ILIKE $${i + 1}`).join(" OR ")})
   ORDER BY slug`,
  needles.map((n) => `%${n}%`)
);
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE slug IN (
     'oha-soup-nigeria','frango-à-cabidela-santomense-sao-tome-and-principe',
     'sambos-madagascar','sambusa','matapa-mozambique','matapa',
     'ogi-akamu-nigeria','nkwobi-nigeria'
   )
   ORDER BY slug`
);
await c.end();
console.log(JSON.stringify({ used: rows, related: related.rows }, null, 2));
