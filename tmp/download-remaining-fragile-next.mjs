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
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    artist: meta.Artist?.value?.replace(/<[^>]+>/g, "").slice(0, 80),
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 180),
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
  api.searchParams.set("srlimit", "10");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title);
}

const searches = [
  "asida",
  "assida",
  "aseeda",
  "semolina porridge",
  "cooked spinach",
  "sauteed spinach",
  "palak paneer",
  "spinach tomato",
  "baklava rolls",
  "saragli",
  "cigar baklava",
  "joulash",
  "kunafa rolls",
  "mashed pumpkin",
  "pumpkin puree",
  "mofo gasy",
  "vitumbua",
];
const found = {};
for (const q of searches) {
  found[q] = await searchCommons(q);
  await sleep(400);
}
console.log(JSON.stringify(found, null, 2));

const downloads = [
  ["Mashedpumpkin.jpg", "File:Mashedpumpkin.jpg"],
  ["Spanakh_ar.jpg", "File:سبانخ.jpg"],
  ["AlooPalakRecipeStep17.jpg", "File:AlooPalakRecipeStep17.jpg"],
  ["Tunisian_Assida_retry.jpg", "File:Tunisian Assida.jpg"],
  ["Asida.jpg", "File:Asida.jpg"],
  ["Aseeda.jpg", "File:Aseeda.jpg"],
];
const downloaded = [];
for (const [name, title] of downloads) {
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
    license: info.license,
    desc: info.desc,
    artist: info.artist,
  });
  await sleep(250);
}
console.log("\nDOWNLOADS");
console.log(JSON.stringify(downloaded, null, 2));
