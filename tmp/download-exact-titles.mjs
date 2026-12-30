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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 240),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Sambusa_commons.jpg", "File:Sambusa.jpg"],
  ["Somali_sambusa.jpg", "File:Somali Sambusa.jpg"],
  ["Sambuus.jpg", "File:Sambuus.jpg"],
  ["Samosas_plate2.jpg", "File:Samosas.jpg"],
  ["OhaSoup.jpg", "File:OhaSoup.jpg"],
  ["Oha_Soup_alt.jpg", "File:Oha Soup.jpg"],
  ["Oha_soup_dot.jpg", "File:Ọha Soup.jpg"],
  ["Oha_native.jpg", "File:Native Ufa Soup\"OHA SOUP\".jpg"],
  ["Oha_garri2.jpg", "File:Ọha Soup and Garri.jpg"],
  ["Pumpkin_pap2.jpg", "File:Pumpkin pap.jpg"],
  ["Butternut.jpg", "File:Butternut.jpg"],
  ["Waterblommetjie_bredie.jpg", "File:Waterblommetjiebredie.jpg"],
  ["Lamb_bredie.jpg", "File:Tomato bredie.jpg"],
  ["Pondu2.jpg", "File:Pondu.jpg"],
  ["Cassava_leaves_stew.jpg", "File:Cassava leaf stew.jpg"],
  ["Koki_gif_skip.jpg", "File:Le KOKI.gif"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(200);
  if (!info.url) {
    downloaded.push({ name, title, missing: true });
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  const saved = jpeg && buf.length >= 20 * 1024;
  if (saved) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name, title: info.title, bytes: buf.length, mime: info.mime, jpeg,
    license: info.license, desc: info.desc, saved, http: res.status, missing: info.missing,
  });
  await sleep(150);
}
writeFileSync("output/unsplash-repair-exact-titles.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
