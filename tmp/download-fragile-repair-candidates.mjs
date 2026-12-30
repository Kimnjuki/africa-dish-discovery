import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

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
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => p.title);
}

const files = [
  ["EgFoodLentilSoup.jpg", "File:EgFoodLentilSoup.jpg"],
  ["Fish_pepper_soup.jpg", "File:Fish pepper soup.jpg"],
  ["African_Catfish_Pepper_Soup.jpg", "File:African Cat-Fish Pepper Soup.jpg"],
  ["Mpotompoto.jpg", "File:Mpotompoto.jpg"],
  ["Yam_Porridge_Mpotompoto.jpg", "File:Yam Porridge (Mpotompoto).jpg"],
  ["Soupou_Kandja.jpg", "File:Soupou Kandja.jpg"],
  ["Okro_Stew_Crab_Fish.jpg", "File:Okro Stew with Crab & Fish.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  const url = info?.thumburl || info?.url;
  if (!url) {
    downloaded.push({ name, error: "missing" });
    continue;
  }
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({ name, bytes: buf.length, mime: info?.mime });
  await sleep(200);
}

const extra = {};
for (const q of [
  "pumpkin mash",
  "mashed pumpkin",
  "pumpkin puree",
  "spinach stew",
  "spinach soup",
  "phyllo pastry",
  "filo pastry nuts",
  "baklava phyllo",
  "semolina pudding",
  "semolina porridge",
  "rice pancake",
  "rice fritters",
  "cornmeal porridge",
  "tomato corn porridge",
]) {
  extra[q] = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of extra[q].slice(0, 6)) console.log(" ", t);
  await sleep(250);
}

writeFileSync("output/fragile-repair-candidates.json", JSON.stringify({ downloaded, extra }, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
