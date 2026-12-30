import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const root = resolve(".");
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

async function fetchText(url) {
  const res = await fetch(url, { redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), text: await res.text() };
}

const egypt = await fetchText("https://www.ladhaquest.com/country/egypt");
const stp = await fetchText("https://www.ladhaquest.com/country/sao-tome-and-principe");
const about = await fetchText("https://www.ladhaquest.com/about");
const recipeIndex = await fetchText("https://www.ladhaquest.com/recipe-index");
const blog = await fetchText("https://www.ladhaquest.com/blog");
const molokhia = await fetchText("https://www.ladhaquest.com/recipe/molokhia-bouillabaisse");

function hrefs(html) {
  return [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
}

console.log("LIVE egypt status", egypt.status, "recipe links", hrefs(egypt.text).filter((h) => h.includes("/recipe/")).length);
console.log(hrefs(egypt.text).filter((h) => h.includes("/recipe/") || h.includes("recipe-index")));
console.log("LIVE stp recipe links");
console.log(hrefs(stp.text).filter((h) => h.includes("/recipe/") || h.includes("recipe-index")));
console.log("LIVE about email hrefs", hrefs(about.text).filter((h) => /mail|cdn-cgi|hello@|privacy@/.test(h)));
console.log("about has mailto", about.text.includes("mailto:"), "cdn-cgi", about.text.includes("cdn-cgi"), "email_off", about.text.includes("email_off"));
console.log("LIVE recipe-index href recipes", hrefs(recipeIndex.text).filter((h) => h.includes("/recipe/")).length);
console.log("LIVE blog hrefs", hrefs(blog.text).filter((h) => h.includes("/blog/")));
console.log("LIVE molokhia", molokhia.status, molokhia.location);

const client = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
const slugs = [
  "molokhia-bouillabaisse",
  "molokhia-bouillabaisse-egypt-mina",
  "baharat-egypt-mina",
  "alexandria-fish-fry-egypt-mina",
  "alexandria-steak-sandwiches-egypt-mina",
  "baharat-chicken-in-grape-leaves-with-tangerine-labne-egypt-mina",
  "baklava-napoleon-egypt-mina",
  "black-harissa-lamb-chops-with-fava-beans-peas-mint-and-dried-lime-yogurt-egypt-mina",
  "blistered-cherry-tomatoes-egypt-mina",
  "cardamom-candied-pistachios-egypt-mina",
  "fruta-pão-assada-sao-tome-and-principe",
  "fruta-pao-assada-sao-tome-and-principe",
  "ishink-niger",
  "banana-sao-tome-and-principe",
];
const { rows } = await client.query(
  `select slug, name, status, noindex, country, image_url is not null as has_image
   from recipes where slug = any($1::text[]) order by slug`,
  [slugs]
);
console.log("DB rows", rows);

const { rows: egyptMina } = await client.query(
  `select slug, status, noindex from recipes where slug like '%egypt-mina' order by slug`
);
console.log("egypt-mina count", egyptMina.length, "published", egyptMina.filter((r) => r.status === "published" && !r.noindex).length);

const { rows: published } = await client.query(
  `select slug, country, name from recipes
   where status='published' and coalesce(noindex,false)=false
     and slug is not null
     and (is_african is true or continent='Africa')
   order by country, name`
);
console.log("published african", published.length);

await client.end();

const countryDir = resolve(root, "public/country");
let countryLinkCount = 0;
const bad = [];
for (const name of readdirSync(countryDir, { withFileTypes: true })) {
  if (!name.isDirectory()) continue;
  const file = resolve(countryDir, name.name, "index.html");
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");
  for (const href of hrefs(html)) {
    if (href.startsWith("/recipe/") || href.includes("recipe-index?country=")) {
      countryLinkCount++;
      if (/[^\u0000-\u007f]/.test(href) || href.includes("recipe-index?country=") || href.includes("-egypt-mina")) {
        bad.push(`${name.name} ${href}`);
      }
    }
  }
}
console.log("committed country recipe/index links", countryLinkCount, "suspect", bad.length);
console.log(bad.slice(0, 40));
