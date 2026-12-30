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
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Koliko.jpg", "File:Koliko.jpg"],
  ["Koliko_01.jpg", "File:Plat d'ignames frits (Koliko) 01.jpg"],
  ["Koliko_02.jpg", "File:Plat d'ignames frits (Koliko) 02.jpg"],
  ["Koliko_prep_01.jpg", "File:Préparation de Koliko (igname) 01.jpg"],
  ["Fried_Yam_Dundu.jpg", "File:Fried Yam (Dundu).jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(160);
  if (!info.url || info.missing) {
    downloaded.push({ name, title, missing: true });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
    downloaded.push({ name, title, bytes: buf.length, jpeg: true, license: info.license, desc: info.desc, saved: true });
  } else {
    downloaded.push({ name, title, bytes: buf.length, mime: info.mime, jpeg, saved: false, desc: info.desc });
  }
}
writeFileSync("output/koliko-candidates.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
