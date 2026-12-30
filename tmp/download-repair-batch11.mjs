import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import pg from "pg";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync("tmp/repair-candidates", { recursive: true });

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

async function commonsSearch(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "10");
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
  "samosa plate",
  "Ethiopian sambusa",
  "akamu pap",
  "ogi porridge",
  "pumpkin porridge",
  "sorghum porridge bowl",
  "cooked greens tomato onion",
  "blackjack leaves cooked",
  "coconut rice fish",
  "sea snails cooked",
  "lamb stew tamarind",
  "stuffed plantain",
  "steamed maize bread",
  "cassava leaf cake",
  "koba Madagascar",
  "water lily stew",
  "banga soup",
  "palm kernel sauce",
  "abele Sierra Leone",
  "umfino",
  "isijingi",
  "denningvleis",
  "chigumu",
  "likhobe",
];

const search = {};
for (const q of queries) {
  try {
    search[q] = await commonsSearch(q);
  } catch (e) {
    search[q] = [`ERROR ${e.message}`];
  }
  await sleep(400);
}

const files = [
  ["Samosa_plate.jpg", "File:Samosa 4.jpg"],
  ["Beef_samosas.jpg", "File:Beef Samosas.jpg"],
  ["Akamu.jpg", "File:Akamu.jpg"],
  ["Ogi.jpg", "File:Ogi.jpg"],
  ["Pap_akamu.jpg", "File:Pap (akamu).jpg"],
  ["Pumpkin_pap.jpg", "File:Pumpkin pap.jpg"],
  ["Butternut_porridge.jpg", "File:Butternut porridge.jpg"],
  ["Sorghum_porridge_bowl.jpg", "File:Sorghum porridge.jpg"],
  ["Mieliepap.jpg", "File:Mieliepap.jpg"],
  ["Coconut_rice.jpg", "File:Coconut rice.jpg"],
  ["Dried_fish_rice.jpg", "File:Dried fish and rice.jpg"],
  ["Sea_snails_cooked.jpg", "File:Cooked sea snails.jpg"],
  ["Lamb_stew.jpg", "File:Lamb stew.jpg"],
  ["Tamarind.jpg", "File:Tamarind stew.jpg"],
  ["Cassava_leaf.jpg", "File:Cassava leaf stew.jpg"],
  ["Pondu.jpg", "File:Pondu.jpg"],
  ["Banga.jpg", "File:Banga soup.jpg"],
  ["Palm_kernel_soup.jpg", "File:Palm kernel soup.jpg"],
  ["Waterblommetjie.jpg", "File:Waterblommetjiebredie.jpg"],
  ["Koba.jpg", "File:Koba.jpg"],
];

const downloaded = [];
for (const [name, title] of files) {
  const info = await commonsInfo(title);
  await sleep(250);
  if (!info.url) {
    downloaded.push({ name, title, missing: true, searchHint: true });
    continue;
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
  await sleep(200);
}

const extraTitles = [];
for (const titles of Object.values(search)) {
  for (const t of titles) {
    if (typeof t === "string" && t.startsWith("File:") && /\.(jpe?g|JPG|JPEG)$/i.test(t)) extraTitles.push(t);
  }
}
const uniqueExtra = [...new Set(extraTitles)].slice(0, 40);

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const remaining = await c.query(
  `SELECT slug, name, summary, image_url FROM recipes
   WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [[
    "abele-sierra-leone","atoupkou-c-te-d-ivoire","bohobe-ba-poone-lesotho","bouyon-bred-seychelles",
    "caril-de-caracois-mozambique","chigumu-malawi","denningvleis-south-africa","isijingi-south-africa",
    "koba-akondro-madagascar","koko-porridge-nigeria-nigeria","likhobe-lesotho","moroho-oa-lesotho-lesotho",
    "mtsolola-mwana-comoros","mutsine-zimbabwe","ngoana-lesotho","oha-seed-sauce-nigeria","sambusa",
    "umfino-south-africa","waterblommetjiebredie-south-africa"
  ]]
);
await c.end();

writeFileSync(
  "output/unsplash-repair-batch11.json",
  JSON.stringify({ search, downloaded, remaining: remaining.rows, extraTitles: uniqueExtra }, null, 2)
);
console.log(JSON.stringify({ downloaded, searchCounts: Object.fromEntries(Object.entries(search).map(([k, v]) => [k, v.length])), remaining: remaining.rows.map((r) => r.slug) }, null, 2));
