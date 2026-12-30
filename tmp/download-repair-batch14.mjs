import { writeFileSync } from "node:fs";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    desc: (meta.ImageDescription?.value || "").replace(/<[^>]+>/g, "").slice(0, 280),
    url: info?.thumburl || info?.url,
  };
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const files = [
  ["Motoho.jpg", "File:Motoho.jpg"],
  ["Mielies_lesotho.jpg", "File:Mielies.jpg"],
  ["How_we_cook_Lesotho.jpg", "File:How we cook in Lesotho.jpg"],
  ["Cooled_maize_meal.jpg", "File:Cooled maize meal 01.jpg"],
  ["African_Cake_Malawi.jpg", "File:African Cake.JPG"],
  ["Nkhwani.jpg", "File:N'khwani otendera.JPG"],
  ["Green_veg_malawi.jpg", "File:Green vegetables, Blantyre, Malawi.jpg"],
  ["Cooked_green_maize.jpg", "File:Cooked green maize.JPG"],
  ["Sombe_served.jpg", "File:Sombe sauce served with kalo and avocado.jpg"],
  ["Pounded_cassava_palm.jpg", "File:Pounded cassava leaves mixed with palm oil.jpg"],
  ["Cassava_leaves_sombe.jpg", "File:Harvested cassava leaves for sombe sauce preparation.jpg"],
  ["Bogobe_le_thelele.jpg", "File:Bogobe le thelele.jpg"],
  ["Muriwo.jpg", "File:Vegetables ( muriwo ).jpg"],
  ["Cooked_veg_zim.jpg", "File:Cooked vegetables without tomatoes.jpg"],
  ["Ebeh.jpg", "File:Ebeh.jpg"],
  ["Rice_potato_leaves.jpg", "File:Rice and Potato Leaves.jpg"],
  ["Bitter_leaf_pot.jpg", "File:A pot of Bitter Leaf sauce.jpg"],
  ["Cooked_butternut.jpg", "File:Cooked butternut.jpg"],
  ["White_sadza_tsunga.jpg", "File:White sadza and tsunga with dovi.jpg"],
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
  const buf = Buffer.from(await res.arrayBuffer());
  const jpeg = sniffJpeg(buf);
  const saved = jpeg && buf.length >= 20 * 1024;
  if (saved) writeFileSync(`tmp/repair-candidates/${name}`, buf);
  downloaded.push({
    name, title: info.title, bytes: buf.length, mime: info.mime, jpeg,
    license: info.license, desc: info.desc, saved, http: res.status,
  });
  await sleep(140);
}
writeFileSync("output/unsplash-repair-batch14.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify(downloaded, null, 2));
