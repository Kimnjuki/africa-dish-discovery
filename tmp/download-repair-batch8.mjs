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

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title).filter((t) => !/\.(pdf|djvu|webm|ogv|svg|wav|flac)$/i.test(t));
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
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 220),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = [
  "intitle:muboora",
  "intitle:cafreal",
  "intitle:sambusa",
  "intitle:zgougou",
  "intitle:waterblommetjie",
  "intitle:matapa",
  "intitle:koba",
  "intitle:denningvleis",
  "intitle:umfino",
  "intitle:isijingi",
  "intitle:mazondo",
  "intitle:cabidela",
  "intitle:nkwobi",
  "intitle:tihlo",
  "rice peanut butter",
  "peanut rice Zimbabwe",
  "pumpkin leaves cooked Zimbabwe",
  "cooked pumpkin leaves",
  "cassava leaves coconut milk",
  "sea snails coconut",
  "heart of palm salad",
  "melon jam",
  "roasted peanuts bowl",
  "boiled cowpeas",
  "grilled spicy chicken Africa",
  "samosa plate Somalia",
  "sorghum porridge bowl",
  "maize bread steamed Africa",
  "ofe achi",
  "achi soup",
  "oha soup",
  "palm heart salad",
  "cow heel stew",
  "trotters stew Africa",
  "blackjack leaves cooked",
  "wild greens relish Africa",
  "pumpkin pap",
  "butternut porridge",
  "green mealies bread",
  "stuffed plantain",
  "fried fish ugali",
];

const files = [
  ["Tilapia_muboora_peanut_rice.jpg", "File:Tilapia bream, beans, muboora and rice with peanut butter.jpg"],
  ["Bols_Assidat_zgougou_2013.jpg", "File:Bols Assidat zgougou, Tunisie 2013.JPG"],
  ["Cafreal.jpg", "File:Cafreal.jpg"],
  ["Chicken_Cafreal_Goa.jpg", "File:Chicken Cafreal-panji-goa-003.jpg"],
  ["Guinea_Fowl_Cafreal.jpg", "File:Guinea Fowl Cafreal.jpg"],
  ["Ethiopian_Sambusa.jpg", "File:Ethiopian Sambusa.jpg"],
  ["Ugali_Samaki.jpg", "File:Ugali & Samaki.jpg"],
  ["Fried_Tilapia_Ugali_Kisumu.jpg", "File:Fried Tilapia, Ugali, Sukuma Wiki and Kachumbari (From Kisumu).JPG"],
  ["Tilapia_and_ugali.jpg", "File:Tilapia and ugali.jpg"],
  ["Kizaka_feijao.jpg", "File:Kizaka de Feijão e Camarão.JPG"],
  ["Flame_grilled_peri.jpg", "File:Flame-grilled PERi-PERi chicken.jpg"],
  ["Pumpkin_leaves_bouquet.jpg", "File:Pumpkin leaves bouquet.jpg"],
  ["Palm_heart_egg.jpg", "File:Amanida de palmito amb un ou farcit.jpg"],
  ["Gari_roasted_groundnut.jpg", "File:Gari with roasted groundnut.jpg"],
  ["Kelewele_groundnuts.jpg", "File:Kelewele with roasted Groundnuts A Ghanaian Delicacy.jpg"],
];

const search = {};
for (const q of queries) {
  search[q] = await searchCommons(q);
  await sleep(120);
}

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(150);
  if (!info.url) {
    downloaded.push({ name, title, error: "no url" });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name, title, bytes: buf.length, mime: info.mime, jpeg,
    license: info.license, desc: info.desc, saved: jpeg && buf.length >= 20 * 1024, http: res.status,
  });
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const needles = [
  "Nkwobi", "Cabidela", "Tihlo", "Ugali", "Muboora", "Zgougou", "Cafreal",
  "Cowpea", "Paya", "peanut", "Peanut", "palma", "Feij", "matapa", "Matapa",
  "sambusa", "Sambusa", "Sombe", "cassava leaves", "Ginataang", "groundnut",
  "Groundnut", "pakora", "Pakora", "muraba", "heart of palm", "Palmito",
  "relevance/nkwobi", "relevance/ugali-na-samaki", "relevance/cabidela",
  "relevance/tihlo", "relevance/feijao", "relevance/khobwe", "relevance/mazondo",
];
const { rows } = await c.query(
  `SELECT slug, image_url FROM recipes WHERE status='published' AND (${needles.map((_, i) => `image_url ILIKE $${i + 1}`).join(" OR ")}) ORDER BY slug`,
  needles.map((n) => `%${n}%`)
);
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE slug IN (
     'matapa-mozambique','matapa','oha-soup-nigeria','sambos-madagascar','sambusa',
     'frango-à-cabidela-santomense-sao-tome-and-principe','ogi-akamu-nigeria',
     'nkwobi-nigeria','ugali-na-samaki'
   )
   ORDER BY slug`
);
await c.end();

writeFileSync("output/unsplash-repair-batch8.json", JSON.stringify({ search, downloaded, used: rows, related: related.rows }, null, 2));
console.log(JSON.stringify({ downloaded, used: rows, related: related.rows, searchHits: Object.fromEntries(Object.entries(search).map(([k, v]) => [k, v.slice(0, 6)])) }, null, 2));
