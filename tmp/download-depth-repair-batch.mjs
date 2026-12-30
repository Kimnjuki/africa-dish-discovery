import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const jobs = [
  ["Uji_wa_Mchele.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/47/Uji_wa_Mchele.JPG"],
  ["Fried_Grasshoppers_Uganda.jpg", "https://upload.wikimedia.org/wikipedia/commons/8/86/Fried_Grasshoppers_in_Uganda.jpg"],
  ["Nsenene.JPG", "https://upload.wikimedia.org/wikipedia/commons/8/88/Nsenene.JPG"],
  ["Maharagwe_nazi.jpg", "https://upload.wikimedia.org/wikipedia/commons/d/d3/MaharaGwe_yaliyoungwa_kwa_nazi.jpg"],
  ["Fish_coconut_leaf.jpg", "https://upload.wikimedia.org/wikipedia/commons/8/87/Fish_with_coconut_milk_served_in_banana_leaf.jpg"],
  ["Fish_coconut.jpg", "https://upload.wikimedia.org/wikipedia/commons/1/1a/Fish_with_coconut_milk.jpg"],
  ["Fish_curry_coconut.jpg", "https://upload.wikimedia.org/wikipedia/commons/1/10/Fish_curry_with_coconut_milk.jpg"],
  ["Queen_cakes.jpg", "https://upload.wikimedia.org/wikipedia/commons/d/d4/Queen_cakes_%2812094382305%29.jpg"],
  ["Ugali_Maini.jpg", "https://upload.wikimedia.org/wikipedia/commons/6/60/Ugali%2C_Maini_and_Sukuma_managu.jpg"],
  ["Drying_silver_fish.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/74/Drying_silver_fish_01.jpg"],
  ["Mukene_products.jpg", "https://upload.wikimedia.org/wikipedia/commons/2/24/Products_of_Mukene_produced_at_Katosi_landing_site.jpg"],
  ["Grilled_fish_lemon.jpg", "https://upload.wikimedia.org/wikipedia/commons/0/04/Grilled_fish_with_Lemon.jpg"],
  ["Grilled_Fish_2.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/48/Grilled_Fish_2.jpg"],
  ["Grilled_fish_Nigeria.jpg", "https://upload.wikimedia.org/wikipedia/commons/3/37/Grilled_fish_in_Northern_Nigeria.jpg"],
  ["Poisson_sale.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/78/Poisson_sal%C3%A9.jpg"],
  ["Native_Fish_stew.jpg", "https://upload.wikimedia.org/wikipedia/commons/a/ab/Native_Fresh_Fish_stew.jpg"],
  ["Stewed_Fish_01.jpg", "https://upload.wikimedia.org/wikipedia/commons/d/d2/Stewed_Fish_01.jpg"],
  ["Okro_stew_fish.jpg", "https://upload.wikimedia.org/wikipedia/commons/5/52/Okro_stew_with_fish_in_bowl.jpg"],
  ["Egusi_Soup.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/78/Egusi_Soup._Egusi_is_the_indegenious_soup_of_Nigerians._This_soup_is_named_after_the_thickener_-Egusi%3BEgusi_is_gotten_from_Fluted_Pumpkin_or_Melon_seeds..jpg"],
  ["Mbika_flour.jpg", "https://upload.wikimedia.org/wikipedia/commons/6/61/Mbika_-_ground_flour_from_dried_pumpkin_seeds.jpg"],
  ["Wet_fried_coconut_fish.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/7b/Wet_fried_coconut_fish_served_with_ugali_and_creamed_spinach.jpg"],
  ["Cooked_corn_beans.jpg", "https://upload.wikimedia.org/wikipedia/commons/d/d5/Cooked_dried_corn_and_beans.jpg"],
  ["Le_riz_saka.jpg", "https://upload.wikimedia.org/wikipedia/commons/2/21/Le_riz_et_le_saka-saka.jpg"],
  ["Saka_saka_mortar.jpg", "https://upload.wikimedia.org/wikipedia/commons/a/ad/Saka-saka_-_cassava_leaves_in_mortar_and_pestle.jpg"],
  ["Tshaka_Madesu.jpg", "https://upload.wikimedia.org/wikipedia/commons/9/94/Tshaka_Madesu_%28Beans_%EF%BC%86_cassava_leaves_stew%29.jpg"],
  ["Fried_plantain_crisps.jpg", "https://upload.wikimedia.org/wikipedia/commons/b/b0/Fried_Crisps_of_Plantain.jpg"],
  ["Sauce_Arachide_02.jpg", "https://upload.wikimedia.org/wikipedia/commons/6/63/Sauce_d%27Arachide_02.jpg"],
  ["Mofongo.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/41/Mofongo.jpg"],
  ["Etor.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/7d/Ghanaian_Delicacy-_Etor.jpg"],
  ["Soya_skewers.jpg", "https://upload.wikimedia.org/wikipedia/commons/7/78/Flame-kissed_soya_skewers%2C_golden_dodo.jpg"],
  ["Ugali_Dagaa2.jpg", "https://upload.wikimedia.org/wikipedia/commons/9/9e/Ugali_Dagaa.jpg"],
];

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.length >= 12 && buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "webp";
  return "unknown";
}

const report = [];
for (const [name, src] of jobs) {
  const dest = resolve(dir, name);
  if (existsSync(dest) && statSync(dest).size >= 20000) {
    report.push({ name, ok: true, bytes: statSync(dest).size, cached: true, src });
    continue;
  }
  let ok = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(src, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
      if (res.status === 429 || res.status === 503) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const kind = sniff(buf);
      const good = res.ok && buf.length >= 20000 && kind !== "unknown";
      writeFileSync(dest, buf);
      report.push({ name, ok: good, status: res.status, bytes: buf.length, kind, src });
      ok = true;
      break;
    } catch (err) {
      if (attempt === 3) report.push({ name, ok: false, error: String(err), src });
      await sleep(1500 * (attempt + 1));
    }
  }
  if (!ok && !report.find((r) => r.name === name)) report.push({ name, ok: false, src });
  await sleep(400);
}

writeFileSync("output/depth-repair-batch-download.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.filter((r) => r.ok).length, fail: report.filter((r) => !r.ok) }, null, 2));
