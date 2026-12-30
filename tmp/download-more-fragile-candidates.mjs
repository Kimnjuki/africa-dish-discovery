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
  ["Tunisian_Assida.jpg", "File:Tunisian Assida 2018 1.jpg"],
  ["Eating_Asida.jpg", "File:Eating Asida.JPG"],
  ["Sudanese_Asida.jpg", "File:عصيدة السودانية.jpg"],
  ["Griessbrei.jpg", "File:Griessbrei.jpg"],
  ["Baklava_turkish.jpg", "File:Baklava - Turkish special, 80-ply.JPEG"],
];
const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  const url = info?.thumburl || info?.url;
  if (!url) {
    downloaded.push({ name, error: "missing", mime: info?.mime });
    continue;
  }
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({ name, bytes: buf.length, mime: info?.mime, jpeg: buf[0] === 0xff && buf[1] === 0xd8 });
  await sleep(200);
}

for (const q of [
  "pumpkin dish",
  "cooked pumpkin",
  "pumpkin soup bowl",
  "cooked spinach",
  "spinach with tomato",
  "mofo Madagascar",
  "Malagasy rice",
  "gato coco",
  "Egyptian goulash",
  "joulash pastry",
  "corn porridge",
  "akume tomato",
]) {
  const titles = await searchCommons(q);
  console.log(`\n== ${q}`);
  for (const t of titles) console.log(" ", t);
  await sleep(250);
}
console.log(JSON.stringify(downloaded, null, 2));
