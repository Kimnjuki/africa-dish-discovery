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
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(api, { headers: { "User-Agent": UA } });
      break;
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(1500 * (attempt + 1));
    }
  }
  const json = await res.json();
  const page = Object.values(json.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  return {
    title: page?.title || title,
    missing: Boolean(page?.missing) || !info,
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 320),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Nsima_plate.jpg", "File:Nsima.JPG"],
  ["Nsima_on_plate.jpg", "File:Nsima - on a plate - Malawi - Jan 2018 .jpg"],
  ["Cooked_Nsima.jpg", "File:Cooked Nsima.JPG"],
  ["Nsima_relishes.jpg", "File:Nsima Relishes.JPG"],
  ["Nsima_chambo.jpg", "File:Flickr - ggallice - Nsima ^ chambo.jpg"],
  ["Waterblommetjies.jpg", "File:Waterblommetjies.jpg"],
  ["Leg_of_lamb_potjie.jpg", "File:Leg of lamb potjiekos.jpg"],
  ["Umngqusho.jpg", "File:Umngqusho.jpg"],
  ["Samp_and_beans.jpg", "File:Samp and beans.jpg"],
  ["Bouillon_bredes.jpg", "File:Bouillon brèdes.jpg"],
  ["Bredes.jpg", "File:Brèdes.jpg"],
  ["Escargot_curry.jpg", "File:Escargot curry.jpg"],
  ["Palm_kernel_soup.jpg", "File:Palm kernel soup.jpg"],
  ["Banga_soup_palm.jpg", "File:Banga soup.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(180);
  if (!info.url) {
    downloaded.push({ name, title, missing: true });
    continue;
  }
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(info.url, { headers: { "User-Agent": UA } });
      break;
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(1500 * (attempt + 1));
    }
  }
  if (!res?.ok) {
    downloaded.push({ name, title, http: res?.status, failed: true, desc: info.desc, license: info.license });
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  const saved = jpeg && buf.length >= 20 * 1024;
  if (saved) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name,
    title,
    bytes: buf.length,
    mime: info.mime,
    jpeg,
    license: info.license,
    desc: info.desc,
    saved,
    http: res.status,
  });
}

writeFileSync("output/unsplash-repair-batch17.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
