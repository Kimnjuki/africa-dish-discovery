import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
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
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title).filter((t) => !/\.(pdf|djvu|webm|ogv)$/i.test(t));
}

async function catMembers(cat, limit = 16) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "categorymembers");
  api.searchParams.set("cmtitle", cat);
  api.searchParams.set("cmtype", "file");
  api.searchParams.set("cmlimit", String(limit));
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.categorymembers || []).map((r) => r.title);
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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 180),
    url: info?.thumburl || info?.url,
  };
}

const queries = [
  "Nkwobi",
  "cow feet stew",
  "trotters stew",
  "pakora spinach",
  "onion bhaji",
  "mofo Madagascar",
  "pumpkin leaves relish",
  "chibwabwa",
  "cowpeas boiled",
  "black-eyed peas",
  "fried tilapia ugali",
  "grilled chicken Mozambique",
  "chicken cafreal",
  "palm oil stew chicken",
  "moambe sauce",
  "ogi pap",
  "akamu",
  "pumpkin pap",
  "water lily stew",
  "lamb stew tamarind",
  "sweet sour lamb",
  "tripe stew",
  "offal stew",
  "maize bread steamed",
  "mealie bread",
  "banana peanut cake",
  "cassava leaf cake",
  "rice peanut butter",
  "palm hearts",
  "heart of palm salad",
  "snails cooked",
  "sea snails food",
  "zgougou",
  "Aleppo pine pudding",
  "peanut brittle",
  "plantain stuffed",
  "green banana relish",
  "wild spinach cooked",
  "blackjack leaves",
  "sorghum porridge bowl",
  "grain bean stew",
  "barley dough",
  "leaf soup greens bowl",
  "okra relish",
  "palm kernel sauce",
  "oha soup",
  "melon jam",
  "lerotse",
];

const cats = [
  "Category:Nkwobi",
  "Category:Moambe",
  "Category:Samosas",
  "Category:Chicken pies",
  "Category:Okra dishes",
  "Category:Cowpea dishes",
  "Category:Peanut dishes",
  "Category:Cassava dishes",
  "Category:Ugali",
  "Category:Fufu",
  "Category:Pito",
  "Category:Millet beer",
  "Category:Meatballs",
  "Category:Offal dishes",
];

const search = {};
for (const q of queries) {
  search[q] = await searchCommons(q);
  await sleep(180);
}
const categories = {};
for (const cat of cats) {
  categories[cat] = await catMembers(cat);
  await sleep(180);
}

const files = [
  ["Okro_stew_fish_bowl.jpg", "File:Okro stew with fish in bowl.jpg"],
  ["Okro_stew_01.jpg", "File:Okro Stew 01.jpg"],
  ["Cowpeas_rice.jpg", "File:White rice and stew with mashed cowpeas.jpg"],
  ["Pito_calabash.jpg", "File:Pito served in calabash.jpg"],
  ["Pito_calabash2.jpg", "File:Pito in served in calabash 2.jpg"],
  ["Millet_beer_rhumsiki.jpg", "File:Millet beer in Rhumsiki.jpg"],
  ["Sorghum_beer_omalovu.jpg", "File:Sorghum beer or Omalovu giilya.jpg"],
  ["Cow_heels.jpg", "File:Cow heels.jpg"],
  ["Offals_pepper_soup.jpg", "File:Offals pepper soup.jpg"],
  ["Pap_sheba.jpg", "File:Pap with sheba, wors and mutton chop.jpg"],
  ["Akamu_akara.jpg", "File:Akamu and Akara 01.jpg"],
  ["Rice_stew_beans.jpg", "File:Rice and stew and beans.jpg"],
  ["Peanut_brittle_baguio.jpg", "File:Candy Food Baguio's Peanut brittle 8.JPG"],
  ["Peanut_candy_snack.jpg", "File:Peanut candy snack.jpg"],
  ["Kotlety_mielone.jpg", "File:2023 Kotlety mielone.jpg"],
  ["Frikadelle.jpg", "File:020230716 Frikadelle mit Gemüse und Kartoffeln.jpg"],
  ["Sombe_pounded_palm.jpg", "File:Pounded cassava leaves mixed with palm oil.jpg"],
  ["Sombe_boiled.jpg", "File:Sombe - boiled pounded cassava leaves 03.jpg"],
  ["Chicken_moambe_fries_check.jpg", "File:Chicken moambe with French fries (14792587921).jpg"],
  ["Dumplings_phikwe.jpg", "File:Dumplings and chicken stew for lunch at Selebi Phikwe.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  if (!info.url) {
    downloaded.push({ name, title, error: "missing" });
    await sleep(160);
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({
    name,
    title: info.title,
    bytes: buf.length,
    mime: info.mime,
    jpeg: buf[0] === 0xff && buf[1] === 0xd8,
    license: info.license,
    desc: info.desc,
  });
  await sleep(180);
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows: live } = await c.query(
  `SELECT slug, image_url FROM recipes WHERE status='published' AND COALESCE(noindex,false)=false`
);
await c.end();
const needles = [
  "Chicken_moambe",
  "Moambe",
  "Okro",
  "Pito",
  "Cow_heel",
  "Nkwobi",
  "Akamu",
  "peanut_brittle",
  "Peanut_brittle",
  "Millet_beer",
  "Sorghum_beer",
  "Samosa",
  "Chicken_Pie",
  "Cassava_boiled_in_coconut",
  "Poulet_brais",
  "African_Spinach",
];
const used = {};
for (const n of needles) {
  used[n] = live.filter((r) => (r.image_url || "").toLowerCase().includes(n.toLowerCase())).map((r) => r.slug);
}

writeFileSync(
  "output/unsplash-repair-batch3.json",
  JSON.stringify({ search, categories, downloaded, used }, null, 2)
);
console.log(JSON.stringify({ search, categories, downloaded, used }, null, 2));
