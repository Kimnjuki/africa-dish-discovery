import { existsSync, readdirSync, readFileSync } from "node:fs";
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
const slugs = [
  "ugali-kenya",
  "ugali",
  "ugali-ke",
  "morsik-kenya",
  "mursik-kenya",
  "mursik",
  "nyama-choma-kenya",
  "nyama-choma",
  "nyama-choma-kenyan-bbq",
  "ful-medames-egypt",
  "ful-medames",
  "ful-medames-sudan",
  "soupou-kandja-senegal",
  "soupou-kandja",
  "sauce-feuille-guinee-guinea",
  "sauce-feuille-guinée-guinea",
];
const { rows } = await client.query(
  `select slug, name, status, noindex, country from recipes where slug = any($1) or name ilike any($2) order by slug`,
  [slugs, ["%ugali%", "%mursik%", "%morsik%", "%ful medames%", "%soupou kandja%", "%nyama choma%"]]
);
await client.end();
console.log("db rows", rows.length);
for (const r of rows) {
  console.log(`${r.slug} | ${r.status} | noindex=${r.noindex} | ${r.country} | ${r.name} | shell=${existsSync(`public/recipe/${r.slug}/index.html`)}`);
}

const recipeDirs = readdirSync("public/recipe");
for (const needle of ["ugali", "mursik", "morsik", "ful-medames", "soupou", "nyama-choma"]) {
  console.log(
    needle,
    recipeDirs.filter((d) => d.includes(needle))
  );
}

const kenya = readFileSync("public/country/kenya/index.html", "utf8");
console.log("kenya ugali-kenya", kenya.includes("/recipe/ugali-kenya"));
console.log("kenya ugali", kenya.includes("/recipe/ugali"));
console.log("kenya nyama-choma-kenya", kenya.includes("/recipe/nyama-choma-kenya"));
console.log("kenya nyama-choma", kenya.includes("/recipe/nyama-choma"));
const egypt = readFileSync("public/country/egypt/index.html", "utf8");
console.log("egypt ful-medames-egypt", egypt.includes("/recipe/ful-medames-egypt"));
console.log("egypt ful-medames", egypt.includes("/recipe/ful-medames"));
const senegal = readFileSync("public/country/senegal/index.html", "utf8");
console.log("senegal soupou", senegal.includes("soupou"));
const ri = readFileSync("public/recipe-index/index.html", "utf8");
console.log("ri nyama-choma-kenya exact", ri.includes('href="/recipe/nyama-choma-kenya"'));
console.log("ri nyama-choma exact", ri.includes('href="/recipe/nyama-choma"'));
console.log("ri ugali-kenya", ri.includes("/recipe/ugali-kenya"));
console.log("ri morsik", ri.includes("morsik") || ri.includes("mursik"));
