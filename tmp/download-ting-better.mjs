import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function commonsSearch(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "12");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((s) => s.title);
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
    missing: Boolean(page?.missing) || !info,
    mime: info?.mime,
    size: info?.size,
    width: info?.width,
    height: info?.height,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
    orig: info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = ["bogobe", "sorghum porridge", "mabele porridge", "intitle:ting porridge", "Taste of tradition sorghum"];
const search = {};
for (const q of queries) {
  search[q] = await commonsSearch(q);
  await sleep(150);
}

const files = [
  ["Taste_of_tradition.jpg", "File:Taste of tradition.jpg"],
  ["Bogobe.jpg", "File:Bogobe.jpg"],
  ["Sorghum_porridge.jpg", "File:Sorghum porridge.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(140);
  if (!info.url || info.missing) {
    downloaded.push({ name, title, missing: true, info });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
    downloaded.push({ name, title, bytes: buf.length, jpeg: true, license: info.license, desc: info.desc, saved: true, size: info.size });
  } else {
    downloaded.push({ name, title, bytes: buf.length, jpeg, saved: false, desc: info.desc });
  }
}

writeFileSync("output/ting-better-candidates.json", JSON.stringify({ search, downloaded }, null, 2));
console.log(JSON.stringify({ search, downloaded }, null, 2));
