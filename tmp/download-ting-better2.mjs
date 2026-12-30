import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    missing: Boolean(page?.missing) || !info,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Sorghum_Porridge_flickr.jpg", "File:Sorghum Porridge (37080709883).jpg"],
  ["Sorghum_and_wheat_porr.jpg", "File:Sorghum and wheat porr.jpg"],
  ["Bogobe_lerotse.jpg", "File:Bogobe jwa lerotse (yellow melon sorghum).jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(150);
  if (!info.url || info.missing) {
    downloaded.push({ name, title, missing: true });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  if (sniffJpeg(buf) && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
    downloaded.push({ name, title, bytes: buf.length, license: info.license, desc: info.desc, saved: true });
  } else {
    downloaded.push({ name, title, bytes: buf.length, saved: false, desc: info.desc });
  }
}
writeFileSync("output/ting-better-candidates2.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
