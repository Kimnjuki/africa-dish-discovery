import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const files = [
  ["Fumbwa.jpg", "File:Fumbwa.jpg"],
  ["Mfumbwa_sauce_fufu.jpg", "File:Mfumbwa - sauce with fufu.jpg"],
  ["Mfumbwa_peanut.jpg", "File:Mfumbwa - Gnetum africanum with peanut butter.jpg"],
  ["Liboke_entrouvert.jpg", "File:Liboke entrouvert 03.JPG"],
  ["Coconut_Rice.jpg", "File:Coconut Rice.jpg"],
  ["Special_Coconut_Rice.jpg", "File:Special Coconut Rice.jpg"],
  ["Coconut_rice_chips.jpg", "File:Coconut rice with Potato chips.jpg"],
  ["Charcoal_Roasted_Ripe_Plantain.jpg", "File:Charcoal Roasted Ripe Plantain.jpg"],
  ["Grilled_plantain.jpg", "File:Grilled plantain.jpg"],
  ["Boli_plantain.jpg", "File:Boli-plantain.jpg"],
  ["Roasted_plantain_groundnut2.jpg", "File:Roasted plantain with groundnut.jpg"],
];

const extraQueries = [
  "mkate mayai tanzania",
  "chipsi mayai bread",
  "egg sandwich africa",
  "zanzibar pizza food",
  "pizza forodhani gardens",
  "boiled cassava",
  "cooked cassava plate",
  "cassava and groundnut",
  "cassava with peanut",
  "manioc arachide",
  "liboke 03",
];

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
  const page = Object.values(json.query?.pages || {})[0];
  return page?.imageinfo?.[0] || null;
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
  api.searchParams.set("iiurlwidth", "1280");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => ({
    title: p.title,
    url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url,
  }));
}

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  if (!info?.thumburl && !info?.url) {
    downloaded.push({ name, title, error: "missing" });
    continue;
  }
  const url = info.thumburl || info.url;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve(dir, name), buf);
  downloaded.push({ name, title, bytes: buf.length, url });
  await sleep(250);
}

const extra = [];
for (const q of extraQueries) {
  const results = await searchCommons(q);
  extra.push({ q, results });
  console.log(`\n== ${q}`);
  for (const r of results.slice(0, 6)) console.log(" ", r.title);
  await sleep(300);
}

writeFileSync(
  "output/remaining-thin-hero-candidates.json",
  JSON.stringify({ downloaded, extra }, null, 2)
);
console.log(JSON.stringify(downloaded, null, 2));
