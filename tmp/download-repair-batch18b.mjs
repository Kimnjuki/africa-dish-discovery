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
    license: meta.LicenseShortName?.value,
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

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

const files = [
  ["Roasted_Maize_Kenya_Village.jpg", "File:Roasted Maize Kenya Village.jpg"],
  ["Roasted_Maize_in_Kenya.jpg", "File:Roasted Maize in Kenya.jpg"],
  ["Kenyans_Love_roasted_Maize.jpg", "File:Kenyans Love roasted Maize as it is a good source of vital nutritional value to the body. U will find roasted maize being sold in almost all parts of our country by the roadside.maize.jpg"],
  ["Street_Roasted_Maize_Lamu.jpg", "File:Street Roasted Maize Seller in Lamu.jpg"],
  ["Roadside_maize_vendor.jpg", "File:A Roadside maize vendor roasts maize for sale.jpg"],
  ["Roasted_Maize.jpg", "File:Roasted Maize.jpg"],
  ["Grilled_mealie_cobs.jpg", "File:A line of grilled mealie meal cob on display on braiistand.jpg"],
  ["Dried_kapenta_fish.jpg", "File:Dried kapenta fish.jpg"],
  ["Dried_carpenta.jpg", "File:Dried carpenta.jpg"],
  ["Chicken_sosatie.jpg", "File:Chicken sosatie.jpg"],
  ["Sosaties_braai.jpg", "File:Sosaties braai.jpg"],
  ["Ginger_beer_bottle.jpg", "File:Ginger beer.jpg"],
  ["Homemade_ginger_beer.jpg", "File:Homemade ginger beer.jpg"],
  ["Ginger_beer_glass.jpg", "File:Glass of ginger beer.jpg"],
  ["Fried_yam.jpg", "File:Fried yam.jpg"],
  ["Yam_chips.jpg", "File:Yam chips.jpg"],
  ["Fried_yam_chips.jpg", "File:Fried yam chips.jpg"],
  ["Dundun.jpg", "File:Dundun.jpg"],
  ["Cassava_leaves.jpg", "File:Cassava leaves.jpg"],
  ["Saka_saka_mortar.jpg", "File:Saka-saka - cassava leaves in mortar and pestle.jpg"],
  ["Beans_wheat.jpg", "File:Beans and wheat.jpg"],
  ["Samp.jpg", "File:Samp.jpg"],
  ["Pumpkin_porridge.jpg", "File:Pumpkin porridge.jpg"],
  ["Butternut_soup.jpg", "File:Butternut soup.jpg"],
  ["Lamb_curry.jpg", "File:Lamb curry.jpg"],
  ["Cape_Malay_curry.jpg", "File:Cape Malay curry.jpg"],
  ["Escargots.jpg", "File:Escargots.jpg"],
  ["Snails_cooked.jpg", "File:Cooked snails.jpg"],
  ["Green_soup.jpg", "File:Green soup.jpg"],
  ["Spinach_soup.jpg", "File:Spinach soup.jpg"],
  ["Hertzoggie_close.jpg", "File:Hertzoggie.jpg"],
  ["Apricot_jam_tarts.jpg", "File:Jam tarts.jpg"],
  ["Gateau_piment.jpg", "File:Gateau piment.jpg"],
  ["Gato_piment.jpg", "File:Gato piment.jpg"],
  ["Cabbage_carrot_salad.jpg", "File:Coleslaw.jpg"],
  ["Sheep_head.jpg", "File:Sheep's head.jpg"],
  ["Fritters.jpg", "File:Fritters.jpg"],
  ["Maize_fritters.jpg", "File:Corn fritters.jpg"],
  ["Waterblommetjie_bredie.jpg", "File:Waterblommetjie bredie.jpg"],
  ["Waterblommetjies_cooked.jpg", "File:Waterblommetjies cooked.jpg"],
];

const extraQueries = [
  "ginger beer",
  "fried yam chips",
  "cooked kapenta",
  "kapenta relish",
  "ravitoto Madagascar",
  "pumpkin maize porridge",
  "cooked waterblommetjie",
  "sea snail curry",
  "green leaf soup",
  "wheat berry beans",
  "gateau piment Mauritius",
  "sheep head cooked Africa",
];

const search = {};
for (const q of extraQueries) {
  search[q] = await commonsSearch(q);
  await sleep(160);
}

const downloaded = [];
async function downloadOne(name, title) {
  const info = await commonsInfo(title);
  await sleep(140);
  if (!info.url || info.missing) {
    downloaded.push({ name, title, missing: true });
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
    downloaded.push({ name, title, http: res?.status, failed: true });
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  if (jpeg && buf.length >= 20 * 1024) {
    writeFileSync(`tmp/repair-candidates/${name}`, buf);
    downloaded.push({ name, title, bytes: buf.length, jpeg: true, license: info.license, desc: info.desc, saved: true });
  } else {
    downloaded.push({ name, title, bytes: buf.length, mime: info.mime, jpeg, desc: info.desc, saved: false });
  }
}

for (const [name, title] of files) {
  await downloadOne(name, title);
}

writeFileSync("output/unsplash-repair-batch18b.json", JSON.stringify({ search, downloaded }, null, 2));
console.log(JSON.stringify({
  search,
  saved: downloaded.filter((d) => d.saved).map((d) => ({ name: d.name, title: d.title, bytes: d.bytes, desc: d.desc })),
  missing: downloaded.filter((d) => d.missing).map((d) => d.title),
}, null, 2));
