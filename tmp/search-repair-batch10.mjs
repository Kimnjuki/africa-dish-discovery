import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import pg from "pg";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

async function commonsSearch(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((s) => s.title);
}

async function commonsInfo(title) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url|mime|size|extmetadata");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  return {
    title: page?.title || title,
    mime: info?.mime,
    size: info?.size,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 220),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = [
  "intitle:matapa",
  "cassava leaves coconut",
  "intitle:mazondo",
  "cow heel stew",
  "trotters stew",
  "paya stew",
  "roasted groundnuts bowl",
  "roasted peanuts shelled",
  "hearts of palm salad plate",
  "palm heart salad plated",
  "fried fish ugali",
  "ugali samaki",
  "intitle:ugali fish",
  "cabidela galinha",
  "watermelon jam jar",
  "melon preserve jar",
  "lerotse",
  "cooked pumpkin leaves tomato",
  "muboora cooked",
  "spinach pakora africa",
  "leaf fritters",
];

const search = {};
for (const q of queries) {
  search[q] = await commonsSearch(q);
  await sleep(350);
}

const files = [
  ["Matapa_close.jpg", "File:Matapa.jpg"],
  ["Matapa_mozambique.jpg", "File:Matapa Mozambique.jpg"],
  ["Cassava_leaves_coconut.jpg", "File:Cassava leaves in coconut milk.jpg"],
  ["Paya.jpg", "File:Paya.jpg"],
  ["Paya_curry.jpg", "File:Paya curry.jpg"],
  ["Cow_foot_stew.jpg", "File:Cow foot stew.jpg"],
  ["Roasted_peanuts_shelled.jpg", "File:Roasted peanuts.jpg"],
  ["Peanuts_roasted_bowl.jpg", "File:Roasted peanuts bowl.jpg"],
  ["Hearts_of_palm_salad.jpg", "File:Hearts of palm salad.jpg"],
  ["Palmito_salad.jpg", "File:Ensalada de palmitos.jpg"],
  ["Ugali_fried_fish.jpg", "File:Ugali and fried fish.jpg"],
  ["Samaki_ugali.jpg", "File:Samaki na ugali.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(250);
  if (!info.url) {
    downloaded.push({ name, title, missing: true });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  const saved = jpeg && buf.length >= 20 * 1024 && (info.mime || "").includes("jpeg");
  if (saved) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name,
    title: info.title,
    bytes: buf.length,
    mime: info.mime,
    jpeg,
    license: info.license,
    desc: info.desc,
    saved,
    http: res.status,
  });
  await sleep(250);
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const needles = [
  "Ugali_%26_Samaki",
  "Ugali & Samaki",
  "Nkwobi",
  "Cabidela",
  "Tihlo",
  "Beans_and_muboora",
  "Feij",
  "palma",
  "Assidat_Zgougou",
  "Assida_Zgougou",
  "Cafreal",
  "Cowpea",
  "Palak_Pakora",
  "Watermelon_muraba",
  "Rice_and_stew_and_beans",
  "Rice_with_Peanut_Butter",
  "Paya",
  "matapa",
  "Matapa",
];
const used = [];
for (const n of needles) {
  const r = await c.query(
    `SELECT slug, image_url FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND image_url ILIKE $1
     ORDER BY slug`,
    [`%${n}%`]
  );
  used.push({ needle: n, hits: r.rows });
}
await c.end();

const out = { search, downloaded, used };
writeFileSync("output/unsplash-repair-batch10.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
