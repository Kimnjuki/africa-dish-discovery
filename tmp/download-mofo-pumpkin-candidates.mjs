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
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

const files = [
  ["Mofo_gasy.jpg", "File:Mofo gasy.jpg"],
  ["Mofo_gazy.jpg", "File:Mofo gazy.JPG"],
  ["Mofo_gasy_Madagascar.jpg", "File:Mofo gasy de Madagascar.jpg"],
  ["Cooked_Pumpkin.jpg", "File:Cooked Pumpkin.jpg"],
  ["Cooked_Pumpkins.jpg", "File:Cooked Pumpkins.jpg"],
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
  downloaded.push({ name, bytes: buf.length, jpeg: buf[0] === 0xff && buf[1] === 0xd8 });
  await sleep(200);
}

for (const q of [
  "sabaneh",
  "sabanekh",
  "spinach tomato stew",
  "Egyptian spinach",
  "djenkoume",
  "djenkoumé",
  "amiwo",
  "phyllo roll syrup",
  "kunafa",
  "basbousa phyllo",
]) {
  const titles = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of titles) console.log(" ", t);
  await sleep(250);
}
console.log(JSON.stringify(downloaded, null, 2));
