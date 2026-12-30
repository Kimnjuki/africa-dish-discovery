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
  ["Pap_and_spinach.jpg", "File:Pap and spinach.jpg"],
  ["Pap_spinach_beans.jpg", "File:South African cuisine of pap and spinach with beans.jpg"],
  ["Pap_ogi.jpg", "File:Pap (ogi).jpg"],
  ["Dijo_tsa_Basotho.jpg", "File:Dijo tsa Basotho.jpg"],
  ["Traditional_pap.jpg", "File:Traditional pap.jpg"],
  ["Waterblommetjies_tin.jpg", "File:Aponogeton distachyos - Waterblommetjies from tin.JPG"],
  ["WLA_Cookoff.jpg", "File:Wiki Loves Africa Cook-off.JPG"],
  ["WLA_Cookoff1.jpg", "File:Wiki Loves Africa Cook-off1.JPG"],
  ["WLA_Cookoff2.jpg", "File:Wiki Loves Africa Cook-off2.JPG"],
  ["WLA_Cookoff3.jpg", "File:Wiki Loves Africa Cook-off3.JPG"],
  ["WLA_Cookoff4.jpg", "File:Wiki Loves Africa Cook-off4.JPG"],
  ["WLA_Cookoff5.jpg", "File:Wiki Loves Africa Cook-off5.JPG"],
  ["WLA_Cookoff6.jpg", "File:Wiki Loves Africa Cook-off6.JPG"],
  ["WLA_Cookoff8.jpg", "File:Wiki Loves Africa Cook-off8.JPG"],
  ["WLA_Cookoff9.jpg", "File:Wiki Loves Africa Cook-off9.JPG"],
  ["WLA_Cookoff11.jpg", "File:Wiki Loves Africa Cook-off11.JPG"],
  ["WLA_Cookoff13.jpg", "File:Wiki Loves Africa Cook-off13.JPG"],
  ["WLA14.jpg", "File:Wiki Loves Africa14.JPG"],
  ["WLA15.jpg", "File:Wiki Loves Africa15.JPG"],
  ["WLA16.jpg", "File:Wiki Loves Africa16.JPG"],
  ["WLA17.jpg", "File:Wiki Loves Africa17.JPG"],
  ["WLA18.jpg", "File:Wiki Loves Africa18.JPG"],
  ["WLA19.jpg", "File:Wiki Loves Africa19.JPG"],
  ["WLA20.jpg", "File:Wiki Loves Africa20.JPG"],
  ["WLA21.jpg", "File:Wiki Loves Africa21.JPG"],
  ["Tamatie_Bredie.jpg", "File:Tamatie Bredie.jpg"],
  ["Chicken_tomato_bredie.jpg", "File:Chicken with tomato bredie (12567481243).jpg"],
  ["Morogo.jpg", "File:Morogo.jpg"],
  ["Wild_spinach.jpg", "File:Wild spinach.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(180);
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
    license: info.license, desc: info.desc, saved, http: res.status,
  });
  await sleep(140);
}
writeFileSync("output/unsplash-repair-batch13.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
