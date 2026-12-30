import { mkdirSync, writeFileSync } from "node:fs";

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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 220),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Mazondo_trotters.jpg", "File:Cow's trotters (mazondo).jpg"],
  ["Palm_heart_salad.jpg", "File:Palm heart salad.jpg"],
  ["Heart_of_Palm_Salad.jpg", "File:Heart of Palm Salad (12001647573).jpg"],
  ["Palm_heart_mustard.jpg", "File:Palm heart mustatd salad - Ensalada de palmitos (4806564450).jpg"],
  ["Roasted_peanuts_bowl.jpg", "File:Roasted peanuts in a bowl.jpg"],
  ["Assidat_Zgougou_Tunisienne.jpg", "File:Assidat Zgougou Tunisienne.jpg"],
  ["Assida_Zgougou_JPG.jpg", "File:Assida Zgougou.JPG"],
  ["Assidat_Zgougou_plain.jpg", "File:Assidat Zgougou.jpg"],
  ["MATAPA.jpg", "File:MATAPA.jpg"],
  ["Pepperpot.jpg", "File:Pepperpot (16135006279).jpg"],
  ["Nkwobi_03.jpg", "File:Nkwobi 03.jpg"],
  ["Zgougou_seeds.jpg", "File:Zgougou graines pin Alep.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(150);
  if (!info.url) {
    downloaded.push({ name, title, error: "no url" });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name, title, bytes: buf.length, mime: info.mime, jpeg,
    license: info.license, desc: info.desc, saved: jpeg && buf.length >= 20 * 1024, http: res.status,
  });
}

writeFileSync("output/unsplash-repair-batch9.json", JSON.stringify({ downloaded }, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
