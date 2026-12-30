import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const files = [
  ["Amaleewa.jpg", "Amaleewa.jpg"],
  ["Labong_bamboo.jpg", "Labong with tinapa (Bamboo shoots in smoked fish with tomato sauce) 1.jpg"],
  ["Coconut_pudding_macau.jpg", "MC 澳門 Macau 路氹 Taipa 金光大道 Cotai 君悅酒店 Grand Hyatt Hotel Mezza9 Nine Restaurant 自助餐 buffet 晚餐 dinner 焦糖椰汁布丁 sweet coconut pudding November 2023 R12S 01.jpg"],
  ["Nilatikan.jpg", "NILATIKAN LATIK SA PANGASINAN AS DESSERT.jpg"],
  ["Beef_liver_rice.jpg", "Rice, Beans, Beef Liver and Green Vegies.jpg"],
  ["Beef_liver_phakwe.jpg", "Beef liver nicely cooked at Phakwe Cattle post.jpg"],
  ["Matooke_luwombo.jpg", "Matooke and Luwombo prepared chicken.JPG"],
  ["Wrapped_luwombo.jpg", "Wrapped Chicken luwombo.JPG"],
  ["Sauce_gombo.jpg", "Sauce gombo.jpg"],
  ["Sauce_gombo_fish.jpg", "Sauce gombo et machoiron fumé.jpg"],
  ["Beef_soup_01.jpg", "Bowl of beef soup, 01.jpg"],
  ["Beef_veg_soup.jpg", "Beef vegetables soup.jpg"],
  ["Omena_ugali.jpg", "Omena & ugali.jpg"],
  ["Grilled_tilapia.jpg", "Grilled tilapia.jpg"],
  ["Grilled_tilapia_001.jpg", "Grilled Tilapia 001.jpg"],
  ["Omena_dagaa.jpg", "Silver Cyprinid or Dagaa, locally known as Omena.jpg"],
  ["Roselle_leaves.jpg", "Rongmei Cuisine - Jack Fruit Seeds and Roselle Leaves.jpg"],
  ["Pudding_coco_chipiona.jpg", "Pudding-casero-de-coco-venta-aurelio-restaurante-chipiona.JPG"],
];

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  return "unknown";
}

async function downloadNamed(localName, commonsTitle) {
  const dest = resolve(dir, localName);
  if (existsSync(dest) && statSync(dest).size >= 20 * 1024) {
    return { localName, ok: true, cached: true, bytes: statSync(dest).size };
  }
  const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(commonsTitle)}?width=1400`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
    if (res.status === 429 || res.status === 503) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (!res.ok) return { localName, ok: false, status: res.status, title: commonsTitle };
    const buf = Buffer.from(await res.arrayBuffer());
    const kind = sniff(buf);
    if (buf.length < 20 * 1024 || kind === "unknown") {
      return { localName, ok: false, bytes: buf.length, kind, title: commonsTitle };
    }
    writeFileSync(dest, buf);
    return { localName, ok: true, bytes: buf.length, kind, title: commonsTitle };
  }
  return { localName, ok: false, status: 429, title: commonsTitle };
}

const downloads = [];
for (const [local, title] of files) {
  downloads.push(await downloadNamed(local, title));
  console.log(JSON.stringify(downloads.at(-1)));
  await sleep(400);
}
writeFileSync("output/depth-hero-picks-download.json", JSON.stringify(downloads, null, 2));
