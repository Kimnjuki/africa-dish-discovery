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
  api.searchParams.set("iiprop", "url|mime|size|extmetadata");
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  return {
    title: page?.title || title,
    missing: page?.missing !== undefined,
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    artist: meta.Artist?.value?.replace(/<[^>]+>/g, "").slice(0, 90),
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 200),
    url: info?.thumburl || info?.url,
  };
}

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
  return (json.query?.search || []).map((r) => r.title);
}

for (const q of [
  "جلاش",
  "Goulash Masri",
  "Egyptian goulash",
  "Smilebocy goulash",
  "KaterinaStrak spinach",
  "Egyptian spinach",
  "sabanekh",
  "سبانخ بالصلصة",
  "Tunisian Assida",
  "Assida tunisienne",
  "Burma baklava",
  "baklava roll",
]) {
  console.log(`\n== ${q}`);
  for (const t of await searchCommons(q)) console.log(" ", t);
  await sleep(350);
}

const files = [
  ["Spinach_Chickpea_Curry.jpg", "File:Spinach-Chickpea Curry (3117324894).jpg"],
  ["Spinach_Curry.jpg", "File:Spinach Curry.jpg"],
  ["Boiled_spinach.jpg", "File:Boiled spinach.jpg"],
  ["African_Spinach_and_Porridge.jpg", "File:African Spinach and Porridge.jpg"],
  ["Saray_Sarma.jpg", "File:Saray Sarma.jpg"],
  ["Sutlu_irmik.jpg", "File:Sütlü irmik tatlısı in Turkey.jpg"],
  ["Semolina_milk_dessert.jpg", "File:Semolina milk dessert.jpg"],
  ["Mofo_mokary.jpg", "File:Mofo mokary.jpg"],
];
const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  if (!info.url) {
    downloaded.push({ name, title, error: "missing", info });
    await sleep(250);
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({
    name,
    title: info.title,
    bytes: buf.length,
    jpeg: buf[0] === 0xff && buf[1] === 0xd8,
    mime: info.mime,
    license: info.license,
    desc: info.desc,
    artist: info.artist,
  });
  await sleep(250);
}
console.log("\nDOWNLOADS");
console.log(JSON.stringify(downloaded, null, 2));
