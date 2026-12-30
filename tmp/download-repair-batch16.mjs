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
  ["Cooked_vegetables_zim.jpg", "File:Cooked vegetables.jpg"],
  ["Cooked_dried_veg.jpg", "File:Cooked Dried vegetable.jpg"],
  ["Malenge_pumpkin.jpg", "File:Malenge(english pumpkin) 01.jpeg"],
  ["Isinkwa_somfahla.jpg", "File:Corn bread isinkwa somfahla.jpg"],
  ["Mealie_bread01.jpg", "File:Mealie bread01.jpg"],
  ["Mealie_bread02.jpg", "File:Mealie bread02.jpg"],
  ["Rape_cooking.jpg", "File:A pot of rape cooking on stove.jpg"],
  ["Morogo_setswana.jpg", "File:Morogo wa Setswana.jpg"],
  ["Batswana_plate.jpg", "File:A Batswana traditional plate.jpg"],
  ["Pap_pumpkin_spinach.jpg", "File:Pap Pumpkin Spinach Tomato - B&B Warner Beach (7042828051).jpg"],
  ["Saka_saka_cooked.jpg", "File:Saka-saka - pounded and cooked cassava leaves.jpg"],
  ["Saka_saka.jpg", "File:Saka saka.jpg"],
  ["Riz_saka_saka.jpg", "File:Le riz et le saka-saka.jpg"],
  ["Riz_patate.jpg", "File:Riz sauce feuille de patate.jpg"],
  ["Cooked_pumpkin_zim.jpg", "File:Cooked Pumpkin.jpg"],
  ["Cooked_butternuts_zim.jpg", "File:Cooked butternuts.jpg"],
  ["Umxhanxa.jpg", "File:Umxhanxa.jpg"],
  ["Nhopi.jpg", "File:Nhopi yeshamba.jpg"],
  ["Relish_amasi.jpg", "File:Relish-spour milk-Amasi.jpg"],
  ["Cooked_green_maize_hd.jpg", "File:Cooked green Maize.jpg"],
  ["Grated_mealies_dinner.jpg", "File:Dinner with grated mealies.jpg"],
  ["Maisbrood.jpg", "File:Maisbrood1135.jpg"],
  ["Morogo_morula.jpg", "File:Morogo and Morula in a size 30 pot cooking over a fire in Mookane, Botswana.jpg"],
  ["Morogo_dinawa.jpg", "File:Morogo wa Dinawa.jpg"],
  ["Saka_saka_frais.jpg", "File:Saka saka fraîche.jpg"],
  ["Fuba_fumbua.jpg", "File:Fuba e fumbua.jpg"],
  ["Fish_pumpkin.jpg", "File:Fish and Beetroot and pumpkin.jpg"],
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

writeFileSync("output/unsplash-repair-batch16.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded.map((d) => ({ name: d.name, saved: d.saved, bytes: d.bytes, title: d.title, desc: d.desc })), null, 2));
