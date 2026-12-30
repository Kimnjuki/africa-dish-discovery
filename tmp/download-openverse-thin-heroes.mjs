import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
mkdirSync("tmp/repair-candidates", { recursive: true });

const files = [
  ["Zanzibar_pizza_flickr.jpg", "https://live.staticflickr.com/65535/47677063661_53662543cd_b.jpg"],
  ["Zanzibar_pizza_mercury.jpg", "https://live.staticflickr.com/2681/5722766953_940571633f_b.jpg"],
];

async function openverse(q) {
  const api = new URL("https://api.openverse.org/v1/images/");
  api.searchParams.set("q", q);
  api.searchParams.set("page_size", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.results || []).map((r) => ({
    title: r.title,
    url: r.url,
    license: r.license,
    source: r.source,
  }));
}

const downloaded = [];
for (const [name, url] of files) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({ name, status: res.status, bytes: buf.length, type: res.headers.get("content-type") });
}

const searches = {};
for (const q of [
  "cassava peanut Uganda",
  "boiled cassava",
  "groundnut paste cassava",
  "wali wa nazi",
  "coconut rice Tanzania",
  "mkate mayai Tanzania",
  "bread omelette Zanzibar",
]) {
  searches[q] = await openverse(q);
}

writeFileSync("output/openverse-thin-heroes.json", JSON.stringify({ downloaded, searches }, null, 2));
console.log(JSON.stringify({ downloaded, searches }, null, 2));
