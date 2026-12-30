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
  api.searchParams.set("srlimit", "10");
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
  "chigumu",
  "African Cake Malawi",
  "maize banana cake Africa",
  "intitle:chigumu",
  "isijingi",
  "pumpkin porridge maize",
  "butternut porridge",
  "poto-poto pumpkin",
  "intitle:isijingi",
  "bohobe ba poone",
  "green mealie bread",
  "steamed maize bread",
  "mealie bread corn",
  "mutsine",
  "blackjack relish Zimbabwe",
  "cooked bidens pilosa",
  "moroho",
  "thepe Lesotho",
  "wild spinach Lesotho cooked",
  "abele Sierra Leone",
  "cassava leaf cake",
  "potato leaves Sierra Leone",
  "likhobe",
  "samp beans Lesotho",
  "waterblommetjie bredie",
  "denningvleis",
  "oha seed sauce",
  "bouyon bred",
  "atoupkou",
  "caril de caracois",
];

const titles = [
  "File:African Cake.JPG",
  "File:African Cake.jpg",
  "File:Chigumu.jpg",
  "File:Pumpkin porridge.jpg",
  "File:Isijingi.jpg",
  "File:Mealie bread.jpg",
  "File:Cornbread Africa.jpg",
];

const search = {};
const found = new Set(titles);
for (const q of queries) {
  try {
    search[q] = await commonsSearch(q);
    for (const t of search[q]) found.add(t);
  } catch (e) {
    search[q] = { error: String(e) };
  }
  await sleep(220);
}

const downloaded = [];
let n = 0;
for (const title of found) {
  n += 1;
  const info = await commonsInfo(title);
  await sleep(160);
  if (info.missing || !info.url) {
    downloaded.push({ title, missing: true });
    continue;
  }
  if (info.mime && !String(info.mime).includes("jpeg") && !String(info.mime).includes("jpg")) {
    downloaded.push({ title, mime: info.mime, skipped: "not-jpeg", license: info.license, desc: info.desc });
    continue;
  }
  const safe = `B15_${String(n).padStart(2, "0")}_${title.replace(/^File:/, "").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80)}`;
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
    downloaded.push({ title, http: res?.status, failed: true, license: info.license, desc: info.desc });
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const ok = sniffJpeg(buf) && buf.length >= 20 * 1024;
  if (ok) writeFileSync(`tmp/repair-candidates/${safe}`, buf);
  downloaded.push({
    name: ok ? safe : null,
    title,
    bytes: buf.length,
    mime: info.mime,
    jpeg: sniffJpeg(buf),
    saved: ok,
    http: res.status,
    license: info.license,
    desc: info.desc,
  });
}

writeFileSync("output/unsplash-repair-batch15.json", JSON.stringify({ search, downloaded }, null, 2));
console.log(JSON.stringify({
  queries: Object.keys(search).length,
  titles: found.size,
  saved: downloaded.filter((d) => d.saved).length,
  search,
}, null, 2));
