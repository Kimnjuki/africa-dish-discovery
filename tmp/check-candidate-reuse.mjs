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

const needles = [
  "Nkwobi_03",
  "Nkwobi 03",
  "Ugali_%26_Samaki",
  "Ugali_%26%20Samaki",
  "Cabidela_de_galinha",
  "Cabidela de galinha",
  "Eating_Traditional_Tihlo",
  "Eating Traditional Tihlo",
  "Beans_and_muboora",
  "Beans and muboora",
  "Rice_with_Peanut_Butter_Soup",
  "Rice with Peanut Butter Soup",
  "Feij%C3%A3o_com_%C3%B3leo",
  "Feijão com óleo de palma",
  "Rice_and_stew_and_beans",
  "Rice and stew and beans",
  "Assidat_Zgougou.jpg",
  "Assidat Zgougou.jpg",
  "Chicken_Cafreal",
  "Chicken Cafreal",
  "Nigeria_Porridge_Cowpea",
  "Nigeria Porridge Cowpea",
  "Palak_Pakora",
  "Palak Pakora",
  "Palm_heart_mustatd",
  "Palm heart mustatd",
  "Ensalada_de_palmitos",
  "Watermelon_muraba",
  "Watermelon muraba",
  "Matapa.jpg",
  "Paya.jpg",
  "Mutton_Paya",
  "Roasted_peanuts.jpg",
  "Roasted peanuts.jpg",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const hits = [];
for (const n of needles) {
  const r = await c.query(
    `SELECT slug, image_url FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND image_url ILIKE $1`,
    [`%${n}%`]
  );
  if (r.rows.length) hits.push({ needle: n, rows: r.rows });
}
await c.end();
console.log(JSON.stringify({ hits }, null, 2));
