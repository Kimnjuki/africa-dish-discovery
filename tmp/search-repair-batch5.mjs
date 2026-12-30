import { mkdirSync, writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "10");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title).filter((t) => !/\.(pdf|djvu|webm|ogv|svg)$/i.test(t));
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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 200),
    url: info?.thumburl || info?.url,
    size: info?.size,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = [
  "ugali tilapia",
  "ugali fish Kenya",
  "African Dish Ugali with Tilapia",
  "pumpkin leaves cooked",
  "muboora",
  "pumpkin leaf relish",
  "chibwabwa",
  "palm kernel soup",
  "ofe akwu",
  "banga soup",
  "rice and beans palm oil",
  "feijao oleo de palma",
  "beans stew palm oil",
  "cowpeas boiled salt",
  "black eyed peas cooked",
  "assidat zgougou",
  "cabidela",
  "frango cafreal",
  "koba Madagascar",
  "koba ravina",
  "mofo anana",
  "waterblommetjie",
  "denningvleis",
  "mazondo",
  "trotters stew",
  "roasted peanuts maize",
  "likhobe",
  "umfino",
  "sorghum porridge",
  "moroho",
  "mutsine",
  "blackjack relish",
  "abele Sierra Leone",
  "cassava leaf cake groundnut",
  "atoupkou",
  "stuffed plantain fish",
  "tihlo Eritrea",
  "chigumu",
  "bohobe ba poone",
  "green mealie bread",
  "isijingi",
  "pumpkin maize porridge",
  "lengangale",
  "lerotse jam",
  "melon jam bowl",
  "salad palmis",
  "heart of palm salad",
  "caril de caracois",
  "snail curry coconut",
  "mtsolola",
  "coconut rice dried fish",
  "matapa",
  "cassava leaves coconut",
  "sambusa Somalia",
  "sambusa",
  "koko corn porridge",
  "ogi palm oil",
  "ngoana sorghum",
  "bouyon bred",
  "leaf soup Seychelles",
  "khobwe",
];

const search = {};
for (const q of queries) {
  search[q] = await searchCommons(q);
  await sleep(120);
}

const downloadTitles = [
  ["Ugali_tilapia.jpg", "File:African Dish Ugali with Tilapia.jpg"],
  ["Assidat_zgougou.jpg", "File:Assidat zgougou.jpg"],
  ["Assidat_zgougou_2013.jpg", "File:Assidat zgougou, Tunisie 2013.JPG"],
  ["Cabidela.jpg", "File:Cabidela de galinha.JPG"],
  ["Tihlo.jpg", "File:Eating Traditional Tihlo, Ethiopia.jpg"],
  ["Cowpea_porridge.jpg", "File:Nigeria Porridge Cowpea(Beans).jpg"],
  ["Roasted_groundnuts.jpg", "File:Roasted groundnuts.jpg"],
  ["Roasted_Groundnuts2.jpg", "File:Roasted Groundnuts.jpg"],
  ["Coconut_rice_fish.jpg", "File:Coconut rice with boiled fish.jpg"],
  ["Palak_pakora.jpg", "File:Palak Pakora.JPG"],
  ["Watermelon_muraba.jpg", "File:Watermelon muraba in jar.jpg"],
  ["Oha_soup_png.jpg", "File:Ofe Oha (Oha Soup).png"],
];

const downloaded = [];
for (const [name, title] of downloadTitles) {
  const info = await commonsInfo(title);
  await sleep(120);
  if (!info.url) {
    downloaded.push({ name, title, error: "no url", info });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
  }
  downloaded.push({
    name,
    title,
    bytes: buf.length,
    mime: info.mime,
    jpeg,
    license: info.license,
    desc: info.desc,
    saved: jpeg && buf.length >= 20 * 1024,
    http: res.status,
  });
}

writeFileSync("output/unsplash-repair-search-batch5.json", JSON.stringify({ search, downloaded }, null, 2));
console.log(JSON.stringify({ downloaded, searchHits: Object.fromEntries(Object.entries(search).map(([k, v]) => [k, v.slice(0, 5)])) }, null, 2));
