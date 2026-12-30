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
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 160),
    url: info?.thumburl || info?.url,
  };
}

for (const q of [
  "fufu",
  "nkwobi",
  "samosa",
  "okra soup",
  "chicken pie",
  "dolo beer",
  "pumpkin leaves",
  "sorghum porridge",
  "cowpea",
  "meatballs",
  "moambe",
  "assidat zgougou",
  "waterblommetjie",
  "palm heart salad",
  "tripe stew",
  "rice and beans",
  "cassava coconut",
  "maize bread",
  "ugali",
  "fried fish ugali",
]) {
  console.log(`\n== ${q}`);
  for (const t of await searchCommons(q)) console.log(" ", t);
  await sleep(320);
}

const files = [
  ["Garri_flakes.jpg", "File:Cassava Flakes (garri).jpg"],
  ["Kachumbari.jpg", "File:Kachumbari.jpg"],
  ["Banana_bread_plate.jpg", "File:Banana bread loaf on a plate.jpg"],
  ["Plated_grilled_fish.jpg", "File:Plated grilled fish (cropped).jpg"],
  ["Sombe_sauce.jpg", "File:Sombe sauce with meat and ovacado 01.jpg"],
  ["Millet_porridge.png", "File:Millet porridge.png"],
  ["Koko_cooked.jpg", "File:Rouy - soungouf millet flour porridge 4. cooked consistency.jpg"],
];
const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  if (!info.url) {
    downloaded.push({ name, title, error: "missing" });
    await sleep(200);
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
  await sleep(220);
}
console.log("\nDOWNLOADS");
console.log(JSON.stringify(downloaded, null, 2));
