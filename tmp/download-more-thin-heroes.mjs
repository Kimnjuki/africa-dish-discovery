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

async function wikiImages(title) {
  const api = new URL("https://en.wikipedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "images");
  api.searchParams.set("imlimit", "20");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  return (page?.images || []).map((i) => i.title);
}

async function openverse(q) {
  const api = new URL("https://api.openverse.org/v1/images/");
  api.searchParams.set("q", q);
  api.searchParams.set("page_size", "8");
  api.searchParams.set("license_type", "commercial");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  if (!res.ok) return { error: res.status, results: [] };
  const json = await res.json();
  return {
    results: (json.results || []).map((r) => ({
      title: r.title,
      url: r.url,
      thumb: r.thumbnail,
      license: r.license,
      source: r.source,
      foreign: r.foreign_landing_url,
    })),
  };
}

const wiki = {
  zanzibar: await wikiImages("Zanzibar pizza"),
  mkate: await wikiImages("Mkate mayai"),
  fumbwa: await wikiImages("Fumbwa"),
  liboke: await wikiImages("Liboke"),
};

const downloads = [
  ["Bread_Omelette.jpg", "File:BREAD OMELETTE.jpg"],
  ["Bread_Omelette_Sandwich.jpg", "File:Bread Omelette Sandwich.jpg"],
  ["Egg_bread.jpg", "File:Egg bread.jpg"],
  ["Tandoori_Bread_Omelette.jpg", "File:Tandoori Bread Omelette - Home - Chandigarh - India - 0002.jpg"],
];
const downloaded = [];
for (const [name, title] of downloads) {
  const info = await commonsInfo(title);
  const url = info?.thumburl || info?.url;
  if (!url) {
    downloaded.push({ name, title, error: "missing" });
    continue;
  }
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({ name, title, bytes: buf.length });
  await sleep(200);
}

const ov = {
  zanzibar: await openverse("Zanzibar pizza"),
  mkate: await openverse("mkate mayai"),
  cassava: await openverse("boiled cassava peanut"),
  wali: await openverse("coconut rice Tanzania wali"),
};

writeFileSync(
  "output/more-thin-hero-sources.json",
  JSON.stringify({ wiki, downloaded, ov }, null, 2)
);
console.log(JSON.stringify({ wiki, downloaded, ov }, null, 2));
