import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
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

const files = [
  ["Sabanekh.jpg", "File:Sabanekh.jpg"],
  ["Sabanekh2.jpg", "File:Sabanekh ².jpg"],
  ["Plat_de_Djenkoume.jpg", "File:Plat de Djenkoumé.jpg"],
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
}
console.log(JSON.stringify(downloaded, null, 2));
