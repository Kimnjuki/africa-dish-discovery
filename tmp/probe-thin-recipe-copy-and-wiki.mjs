import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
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
const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const slugs = [
  "bananes-au-four-gabon",
  "fumbwa-gabonese-gabon",
  "liboke-ya-malangwa-republic-of-the-congo",
  "mkate-mayai",
  "wali-wa-nazi-tanzania",
  "zanzibar-pizza-tanzania",
  "cassava-groundnut-uganda",
];
const recipes = await c.query(
  `SELECT slug, name, summary, history, ingredients, steps FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);
await c.end();

async function wikiImage(title) {
  const api = new URL("https://en.wikipedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "pageimages|info");
  api.searchParams.set("pithumbsize", "1280");
  api.searchParams.set("inprop", "url");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  return {
    title,
    missing: Boolean(page?.missing),
    pageimage: page?.pageimage || null,
    thumb: page?.thumbnail?.source || null,
    url: page?.fullurl || null,
  };
}

async function commonsInfo(title) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return Object.values(json.query?.pages || {})[0]?.imageinfo?.[0] || null;
}

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("generator", "search");
  api.searchParams.set("gsrsearch", q);
  api.searchParams.set("gsrlimit", "8");
  api.searchParams.set("gsrnamespace", "6");
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => p.title);
}

const wiki = [];
for (const title of [
  "Zanzibar_pizza",
  "Mkate_mayai",
  "Chipsi_mayai",
  "Fumbwa",
  "Liboke",
  "Wali",
  "Cassava",
]) {
  wiki.push(await wikiImage(title));
  await sleep(200);
}

const extraTitles = [];
for (const q of [
  "Zanzibar pizza",
  "pizza Zanzibar food",
  "Forodhani food",
  "street food Stone Town",
  "cassava boiled plate",
  "boiled cassava Africa",
  "manioc bouilli",
  "cassava pieces plate",
  "Casava in pot",
  "egg bread omelette",
  "fried egg on toast",
  "savory french toast",
]) {
  extraTitles.push({ q, titles: await searchCommons(q) });
  await sleep(250);
}

const downloads = [
  ["Casava_in_pot.jpg", "File:Casava in pot 13.jpg"],
  ["Cassava_roll_peanut.jpg", "File:Cassava Roll with Peanut Butter Filling.jpg"],
  ["Bread_toast_fried_egg.jpg", "File:BREAD TOAST WITH FRIED EGG.jpg"],
  ["Roasted_plantain_adabraka.jpg", "File:Roasted Plantain in Adabraka, suburb in Accra.jpg"],
];
const downloaded = [];
for (const [name, title] of downloads) {
  const info = await commonsInfo(title);
  const url = info?.thumburl || info?.url;
  if (!url) {
    downloaded.push({ name, title, error: "missing" });
    continue;
  }
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({ name, title, bytes: buf.length });
  await sleep(200);
}

const out = {
  recipes: recipes.rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    summary: r.summary,
    history: String(r.history || "").slice(0, 280),
    ingredients: r.ingredients,
    steps: r.steps,
  })),
  wiki,
  extraTitles,
  downloaded,
};
writeFileSync("output/thin-hero-recipe-copy.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  recipes: out.recipes.map((r) => ({ slug: r.slug, name: r.name, summary: r.summary })),
  wiki,
  extraTitles,
  downloaded,
}, null, 2));
