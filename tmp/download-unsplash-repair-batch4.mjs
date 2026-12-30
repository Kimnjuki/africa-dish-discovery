import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 180),
    url: info?.thumburl || info?.url,
  };
}

async function searchCommons(q) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("format", "json");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", q);
  api.searchParams.set("srnamespace", "6");
  api.searchParams.set("srlimit", "8");
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const json = await res.json();
  return (json.query?.search || []).map((r) => r.title).filter((t) => !/\.(pdf|djvu|webm|ogv|png)$/i.test(t));
}

const files = [
  ["Nkwobi.jpg", "File:Nkwobi.jpg"],
  ["Nkwobi_01.jpg", "File:Nkwobi 01.jpg"],
  ["Nkwobi_wooden.jpg", "File:Nkwobi Served in a wooden pot.jpg"],
  ["Nkwobi_spicy.jpg", "File:Nigerian Spicy Nkwobi (cow foot).jpg"],
  ["Nkwobi_sauce.jpg", "File:Meat sauce ( Nkwobi) Nigerian dish).jpg"],
  ["Ugali_fish_veg.jpg", "File:A plate of Ugali with fish and vegetables.jpg"],
  ["Muboora_plate.jpg", "File:Tilapia bream, beans, muboora and rice with peanut butter.jpg"],
  ["Peanut_rice_stew.jpg", "File:Beef Stew with Rice with peanut butter.jpg"],
  ["Rice_peanut_soup.jpg", "File:Rice with Peanut Butter Soup.jpg"],
  ["Oha_soup.jpg", "File:Oha soup.jpg"],
  ["Oha_garri.jpg", "File:Ọha Soup and Garri.jpg"],
  ["Oha_mkpafere.jpg", "File:Mkpafere(oha) soup with foofoo.jpg"],
  ["Moambe_point_noir.jpg", "File:Point noir moambé avec riz et malwa.jpg"],
  ["Moambe_pulp.jpg", "File:Moambe - recipe using cooked crushed pulp from oil palm Elaeis guineensis.jpg"],
  ["Mofo_voatavo.jpg", "File:\"Mofo voatavo\" fait maison.jpg"],
  ["Mofo_akondro.jpg", "File:Mofo akondro.jpg"],
  ["Kanda_bhaji.jpg", "File:Kanda Bhaji.JPG"],
  ["Beef_samosas.jpg", "File:Beef Samosas (7558541924).jpg"],
  ["Cooked_snail_lisbon.jpg", "File:Cooked snail in Lisbon.jpg"],
  ["Chiguinha_maputo.jpg", "File:Prato tradicional Chiguinha de cacana e mandioca - Maputo.jpg"],
  ["Peri_chicken.jpg", "File:Flame-grilled PERi-PERi chicken.jpg"],
  ["Lefetlho.jpg", "File:Lefetlho le Mogori.jpg"],
  ["Matoke_chicken.jpg", "File:Matoke and Chicken.jpg"],
  ["African_spinach_porridge.jpg", "tmp/skip"],
];

const queries = [
  "roasted peanuts bowl",
  "groundnuts roasted",
  "pumpkin porridge maize",
  "butternut pap",
  "sorghum porridge",
  "cooked cowpeas",
  "cowpeas dish",
  "bean stew bowl",
  "stewed beans tomato",
  "palm heart",
  "hearts of palm",
  "melon preserve",
  "watermelon jam",
  "maize cake banana",
  "steamed maize bread",
  "green mealie bread",
  "leaf fritters",
  "spinach pakora",
  "palak pakora",
  "wild greens cooked tomato",
  "cooked spinach tomato",
  "cassava leaf peanut",
  "chicken blood vinegar",
  "cabidela chicken",
  "lamb stew Cape",
  "waterblommetjie bredie",
  "water lily flower cooked",
  "assidat zgougou",
  "zgougou cream",
  "koba Madagascar banana",
  "stuffed plantain fish",
  "trotters stew cooked",
  "cooked cow feet",
  "cow heel stew bowl",
  "fish coconut rice",
  "dried fish rice coconut",
  "barley dumpling meat",
  "tihlo",
  "grain bean stew Africa",
  "likhobe",
  "umfino",
  "moroho",
  "oha seed",
  "akpi sauce",
];

const search = {};
for (const q of queries) {
  search[q] = await searchCommons(q);
  await sleep(170);
}

const downloaded = [];
for (const [name, title] of files) {
  if (title.startsWith("tmp/")) continue;
  const info = await commonsInfo(title);
  if (!info.url) {
    downloaded.push({ name, title, error: "missing", mime: info.mime });
    await sleep(150);
    continue;
  }
  const res = await fetch(info.url, { headers: { "User-Agent": UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(resolve("tmp/repair-candidates", name), buf);
  downloaded.push({
    name,
    title: info.title,
    bytes: buf.length,
    mime: info.mime,
    jpeg: buf[0] === 0xff && buf[1] === 0xd8,
    license: info.license,
    desc: info.desc,
  });
  await sleep(160);
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows: live } = await c.query(
  `SELECT slug, image_url FROM recipes WHERE status='published' AND COALESCE(noindex,false)=false`
);
await c.end();
const needles = ["Nkwobi", "Ugali_with_fish", "muboora", "Oha", "moamb", "Mofo", "Bhaji", "snail", "Peri", "peanut"];
const used = {};
for (const n of needles) {
  used[n] = live.filter((r) => (r.image_url || "").toLowerCase().includes(n.toLowerCase())).map((r) => ({ slug: r.slug, url: r.image_url }));
}

writeFileSync("output/unsplash-repair-batch4.json", JSON.stringify({ search, downloaded, used }, null, 2));
console.log(JSON.stringify({ downloaded, used, searchHits: Object.fromEntries(Object.entries(search).filter(([, v]) => v.length)) }, null, 2));
