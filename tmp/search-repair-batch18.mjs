import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

async function commonsSearch(q, limit = 12) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", String(limit));
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(api, { headers: { "User-Agent": UA } });
      break;
    } catch {
      if (attempt === 3) throw new Error(`search failed ${q}`);
      await sleep(1200 * (attempt + 1));
    }
  }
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
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(api, { headers: { "User-Agent": UA } });
      break;
    } catch {
      if (attempt === 3) throw new Error(`info failed ${title}`);
      await sleep(1200 * (attempt + 1));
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
    size: info?.size,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = [
  "hertzoggie",
  "Hertzog tart",
  "waterblommetjie",
  "Aponogeton distachyos food",
  "water lily stew South Africa",
  "pumpkin porridge maize",
  "butternut porridge South Africa",
  "isijingi pumpkin",
  "lamb stew tamarind",
  "Cape Malay lamb curry",
  "denningvleis stew",
  "snail curry coconut",
  "sea snails cooked dish",
  "caracois Mozambique",
  "brèdes soup",
  "bred soup Seychelles",
  "leafy green soup bowl",
  "palm kernel soup",
  "banga soup",
  "ofe akwu",
  "oha soup Nigeria",
  "oha leaves soup",
  "cassava leaf Sierra Leone",
  "potato leaf stew Sierra Leone",
  "plasas Sierra Leone",
  "stuffed plantain fish",
  "atoupkou plantain",
  "wheat beans stew",
  "samp and beans Lesotho",
  "likhobe grains",
  "mahindi choma",
  "roasted maize Kenya",
  "grilled corn cob Africa",
  "kapenta dried fish",
  "dried kapenta Zimbabwe",
  "ravitoto",
  "cassava leaves Madagascar",
  "ginger beer glass Africa",
  "homemade ginger beer",
  "koliko plantain",
  "plantain brochette Ivory Coast",
  "gateau piment",
  "sosatie kebab",
  "sosaties South Africa",
  "calulu fish",
  "okoho soup",
  "boko boko",
];

const titlesToDownload = [
  ["Hertzoggies.jpg", "File:Hertzoggies.jpg"],
  ["Hertzog_tart.jpg", "File:Hertzog tart.jpg"],
  ["Waterblommetjiebredie.jpg", "File:Waterblommetjiebredie.jpg"],
  ["Waterblommetjie.jpg", "File:Waterblommetjie.jpg"],
  ["Aponogeton_flower.jpg", "File:Aponogeton distachyos.jpg"],
  ["Mahindi_choma.jpg", "File:Mahindi choma.jpg"],
  ["Roasted_maize.jpg", "File:Roasted maize.jpg"],
  ["Maize_roasting.jpg", "File:Maize roasting.jpg"],
  ["Kapenta.jpg", "File:Kapenta.jpg"],
  ["Dried_kapenta.jpg", "File:Dried kapenta.jpg"],
  ["Ravitoto.jpg", "File:Ravitoto.jpg"],
  ["Ginger_beer.jpg", "File:Ginger beer.jpg"],
  ["Banga_soup.jpg", "File:Banga soup.jpg"],
  ["Palm_nut_soup.jpg", "File:Palm nut soup.jpg"],
  ["Oha_soup.jpg", "File:Oha soup.jpg"],
  ["Pumpkin_porridge.jpg", "File:Pumpkin porridge.jpg"],
  ["Lamb_stew.jpg", "File:Lamb stew.jpg"],
  ["Sosaties.jpg", "File:Sosaties.jpg"],
  ["Gateau_piment.jpg", "File:Gâteau piment.jpg"],
  ["Calulu.jpg", "File:Calulu.jpg"],
];

const search = {};
for (const q of queries) {
  search[q] = await commonsSearch(q);
  await sleep(160);
}

const downloaded = [];
const seen = new Set();
for (const [name, title] of titlesToDownload) {
  seen.add(title);
}
const extraTitles = [];
for (const hits of Object.values(search)) {
  for (const title of hits) {
    if (!/\.(jpe?g|png)$/i.test(title)) continue;
    if (/pdf|logo|map|flag|icon|stamp|coin/i.test(title)) continue;
    extraTitles.push(title);
  }
}
const uniqueExtra = [...new Set(extraTitles)].slice(0, 40);

async function downloadOne(name, title) {
  const info = await commonsInfo(title);
  await sleep(140);
  if (!info.url || info.missing) {
    downloaded.push({ name, title, missing: true });
    return;
  }
  if (info.mime && !/jpeg|jpg|png/i.test(info.mime)) {
    downloaded.push({ name, title, skipped: info.mime, desc: info.desc, license: info.license });
    return;
  }
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(info.url, { headers: { "User-Agent": UA } });
      break;
    } catch {
      if (attempt === 3) {
        downloaded.push({ name, title, failed: true });
        return;
      }
      await sleep(1200 * (attempt + 1));
    }
  }
  if (!res?.ok) {
    downloaded.push({ name, title, http: res?.status, failed: true, desc: info.desc });
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
    downloaded.push({
      name,
      title,
      bytes: buf.length,
      mime: info.mime,
      jpeg: true,
      license: info.license,
      desc: info.desc,
      saved: true,
      http: 200,
    });
  } else {
    downloaded.push({
      name,
      title,
      bytes: buf.length,
      mime: info.mime,
      jpeg,
      license: info.license,
      desc: info.desc,
      saved: false,
    });
  }
}

for (const [name, title] of titlesToDownload) {
  await downloadOne(name, title);
}
let i = 0;
for (const title of uniqueExtra) {
  if (seen.has(title)) continue;
  i += 1;
  const safe = `B18_${String(i).padStart(2, "0")}_${title.replace(/^File:/, "").replace(/[^\w.-]+/g, "_").slice(0, 70)}`;
  const fname = /\.png$/i.test(title) ? `${safe}.jpg` : safe.endsWith(".jpg") || safe.endsWith(".JPG") ? safe : `${safe}.jpg`;
  await downloadOne(fname, title);
}

writeFileSync("output/unsplash-repair-batch18.json", JSON.stringify({ search, downloaded }, null, 2));
console.log(JSON.stringify({ queries: queries.length, hits: Object.fromEntries(Object.entries(search).map(([k, v]) => [k, v.slice(0, 6)])), saved: downloaded.filter((d) => d.saved).length }, null, 2));
