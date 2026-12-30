import { mkdirSync, writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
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
  ["Ugali_Samaki.jpg", "File:Ugali & Samaki.jpg"],
  ["Fried_Tilapia_Ugali_Kisumu.jpg", "File:Fried Tilapia, Ugali, Sukuma Wiki and Kachumbari (From Kisumu).JPG"],
  ["Tilapia_and_ugali.jpg", "File:Tilapia and ugali.jpg"],
  ["Ugali_Fish_source.jpg", "File:Ugali and Fish source dish.jpg"],
  ["Wet_fried_coconut_ugali.jpg", "File:Wet fried coconut fish served with ugali and creamed spinach.jpg"],
  ["Cafreal.jpg", "File:Cafreal.jpg"],
  ["Chicken_Cafreal_Goa.jpg", "File:Chicken Cafreal-panji-goa-003.jpg"],
  ["Assidat_Zgougou_plain.jpg", "File:Assidat Zgougou.jpg"],
  ["Assida_Zgougou_JPG.jpg", "File:Assida Zgougou.JPG"],
  ["Ethiopian_Sambusa.jpg", "File:Ethiopian Sambusa.jpg"],
  ["Yawo_ugali_usipa.jpg", "File:Yawo food staples - ugali and usipa.jpg"],
  ["Hearts_palm_salad.jpg", "File:Amanida de palmito amb un ou farcit.jpg"],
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

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const needles = [
  "Ugali_%Samaki", "Ugali & Samaki", "Fried_Tilapia", "Tilapia_and_ugali", "Tilapia and ugali",
  "Cafreal", "Zgougou", "Sambusa", "Banga_Soup", "Banga Soup", "Muboora", "Paya",
  "Feij", "palma", "Nkwobi", "Cabidela", "Tihlo", "Cowpea", "Palak", "Groundnuts",
  "Beef_Stew_with_Rice", "Rice_with_Peanut", "African_Dish_Ugali",
];
const { rows } = await c.query(
  `SELECT slug, image_url FROM recipes WHERE status='published' AND (${needles.map((_, i) => `image_url ILIKE $${i + 1}`).join(" OR ")}) ORDER BY slug`,
  needles.map((n) => `%${n}%`)
);
await c.end();
writeFileSync("output/unsplash-repair-batch7.json", JSON.stringify({ downloaded, used: rows }, null, 2));
console.log(JSON.stringify({ downloaded, used: rows }, null, 2));
