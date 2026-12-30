import { mkdirSync, writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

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
    mime: info?.mime,
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 240),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const queries = [
  "sambusa",
  "Somali sambusa",
  "Ethiopian sambusa plate",
  "akamu",
  "ogi pap Nigeria",
  "koba Madagascar",
  "denningvleis",
  "Cape Malay lamb",
  "umfino",
  "isijingi",
  "pumpkin porridge maize",
  "sorghum porridge",
  "blackjack relish",
  "cooked bidens leaves",
  "moroho",
  "waterblommetjie",
  "water lily stew",
  "sea snail curry",
  "escargot coconut curry",
  "stuffed plantain",
  "steamed maize bread",
  "chigumu",
  "likhobe",
  "abele cassava",
  "koki cake Cameroon",
  "bouillon brèdes",
  "palm kernel sauce",
  "ofe akwu",
  "oha soup Nigeria",
  "dried fish coconut rice",
];

const search = {};
for (const q of queries) {
  try {
    search[q] = await commonsSearch(q);
  } catch (e) {
    search[q] = [`ERROR ${e.message}`];
  }
  await sleep(350);
}

const files = [
  ["Koba_cuit.jpg", "File:Koba cuit.jpg"],
  ["Coconut_rice_salad.jpg", "File:COCONUT RICE AND SALAD.jpg"],
  ["Banga_clay.jpg", "File:Eba served with Fresh fish banga soup in a clay pot.jpg"],
  ["Palm_nut_close.jpg", "File:Palm nut soup close up.jpg"],
  ["Koba_prep7.jpg", "File:Préparation koba.7.jpg"],
];

const extraJpeg = [];
for (const titles of Object.values(search)) {
  for (const t of titles) {
    if (typeof t === "string" && t.startsWith("File:") && /\.(jpe?g)$/i.test(t)) extraJpeg.push(t);
  }
}
const uniqueExtra = [...new Set(extraJpeg)].slice(0, 50);

const downloaded = [];
async function downloadOne(name, title) {
  const info = await commonsInfo(title);
  await sleep(220);
  if (!info.url) {
    downloaded.push({ name, title, missing: true });
    return;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  const saved = jpeg && buf.length >= 20 * 1024;
  if (saved) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name,
    title: info.title,
    bytes: buf.length,
    mime: info.mime,
    jpeg,
    license: info.license,
    desc: info.desc,
    saved,
    http: res.status,
  });
  await sleep(180);
}

for (const [name, title] of files) await downloadOne(name, title);

let i = 0;
for (const title of uniqueExtra) {
  const slug = title.replace(/^File:/, "").replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 60);
  await downloadOne(`B12_${i}_${slug}.jpg`, title);
  i += 1;
}

writeFileSync("output/unsplash-repair-batch12.json", JSON.stringify({ search, downloaded, extra: uniqueExtra }, null, 2));
console.log(JSON.stringify({
  searchCounts: Object.fromEntries(Object.entries(search).map(([k, v]) => [k, v.length])),
  saved: downloaded.filter((d) => d.saved).map((d) => ({ name: d.name, title: d.title, bytes: d.bytes, desc: d.desc })),
  failed: downloaded.filter((d) => !d.saved).map((d) => ({ name: d.name, title: d.title, bytes: d.bytes, jpeg: d.jpeg, missing: d.missing })),
}, null, 2));
