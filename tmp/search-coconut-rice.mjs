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
  api.searchParams.set("srlimit", "12");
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
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 180),
    url: info?.thumburl || info?.url,
  };
}

for (const q of ["coconut rice", "nasi lemak", "wali wa nazi", "coconut milk rice", "nasi uduk"]) {
  console.log(`\n== ${q}`);
  for (const t of await searchCommons(q)) console.log(" ", t);
  await sleep(300);
}

const files = [
  ["Nasi_lemak.jpg", "File:Nasi lemak.jpg"],
  ["Coconut_rice_plain.jpg", "File:Coconut rice.jpg"],
  ["Nasi_uduk.jpg", "File:Nasi uduk.jpg"],
];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  if (!info.url) {
    console.log("missing", title);
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  console.log(JSON.stringify({ name, title: info.title, bytes: buf.length, license: info.license, desc: info.desc, mime: info.mime }));
  await sleep(250);
}
