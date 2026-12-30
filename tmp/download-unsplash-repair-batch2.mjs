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
    desc: meta.ImageDescription?.value?.replace(/<[^>]+>/g, "").slice(0, 160),
    url: info?.thumburl || info?.url,
  };
}

const files = [
  ["Samosa_4.jpg", "File:Samosa 4.jpg"],
  ["Samosa_chutney.jpg", "File:Samosa with Chutney.jpg"],
  ["Chicken_Pie.jpg", "File:Chicken Pie.JPG"],
  ["Moambe_chicken_live.jpg", "File:Moambe chicken.jpg"],
  ["Okro_soup.jpg", "File:Okro soup.jpg"],
  ["Okra_soup_pot.jpg", "File:Okra soup pot.jpg"],
  ["Sorghum_Porridge.jpg", "File:Sorghum Porridge (37080709883).jpg"],
  ["Tripe_beef_stew.jpg", "File:Tripe and beef stew.jpg"],
  ["Cassava_boiled_coconut.jpg", "File:Cassava boiled in coconut.jpg"],
  ["Grilled_tilapia_livecheck.jpg", "File:Grilled tilapia.jpg"],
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
console.log(JSON.stringify(downloaded, null, 2));
