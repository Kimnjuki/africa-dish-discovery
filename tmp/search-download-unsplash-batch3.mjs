import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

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
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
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
  "nkwobi",
  "cow foot stew",
  "ugali fish plate",
  "ugali samaki",
  "matapa",
  "cassava leaves stew",
  "mofo anana",
  "pineapple fritters",
  "pumpkin leaves cooked",
  "muboora",
  "chicken blood stew",
  "cabidela",
  "denningvleis",
  "waterblommetjie",
  "frikkadel",
  "meatballs gravy",
  "attieke",
  "millet beer calabash",
  "sorghum beer",
  "cowpea stew",
  "black eyed peas stew",
  "peanut stew chicken",
  "groundnut chicken stew",
  "okra stew bowl",
  "maize meal porridge pap",
  "pumpkin porridge",
  "snail curry",
  "palm heart salad",
  "cow heel",
  "offal stew",
  "bean stew rice",
  "leafy greens maize",
  "tannia",
  "koba madagascar",
  "assida zgougou",
  "pine nuts pudding",
  "peanut candy",
  "groundnut brittle",
  "grilled chicken peri",
  "frango grelhado",
  "fish stew coconut",
  "cassava coconut milk",
  "rice peanut",
  "maize bread",
  "cornbread loaf",
  "dumpling stew",
  "green banana stew",
  "fish coconut curry",
];

const search = {};
for (const q of queries) {
  search[q] = await searchCommons(q);
  await sleep(220);
}
writeFileSync("output/unsplash-repair-search-batch3.json", JSON.stringify(search, null, 2));
console.log(JSON.stringify(search, null, 2));
