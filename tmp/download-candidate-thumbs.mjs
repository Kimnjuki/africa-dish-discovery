import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const dir = resolve("tmp/repair-candidates");
mkdirSync(dir, { recursive: true });

const jobs = [
  ["Rolex_wrap.jpg", "https://upload.wikimedia.org/wikipedia/commons/0/07/Rolex_wrap.jpg"],
  ["Saka-saka_cooked.jpg", "https://upload.wikimedia.org/wikipedia/commons/0/05/Saka-saka_-_pounded_and_cooked_cassava_leaves.jpg"],
  ["Bowl_of_mandazi.jpg", "https://upload.wikimedia.org/wikipedia/commons/6/69/Bowl_of_mandazi.jpg"],
  ["Mtori.jpg", "https://upload.wikimedia.org/wikipedia/commons/b/bd/Mtori.jpg"],
  ["Wrapped_fufu.jpg", "https://upload.wikimedia.org/wikipedia/commons/1/1f/Wrapped_fufu.jpg"],
  ["Mafe.malien.jpg", "https://upload.wikimedia.org/wikipedia/commons/3/31/Mafe.malien.jpg"],
  ["Bushmeat_Ghana.jpg", "https://upload.wikimedia.org/wikipedia/commons/e/e4/Bushmeat_-_Buschfleisch_Ghana.JPG"],
  ["Malewa.JPG", "https://upload.wikimedia.org/wikipedia/commons/6/62/Malewa.JPG"],
  ["Malewa_1.JPG", "https://upload.wikimedia.org/wikipedia/commons/1/1a/Malewa_1.JPG"],
  ["Eru_Soup.jpg", "https://upload.wikimedia.org/wikipedia/commons/5/5f/Eru_Soup.jpg"],
  ["Water_fufu_and_Eru.jpg", "https://upload.wikimedia.org/wikipedia/commons/b/b3/Water_fufu_and_Eru.jpg"],
  ["Le_Eru.jpg", "https://upload.wikimedia.org/wikipedia/commons/e/ef/Le_Eru%2C_un_plat_camerounais.jpg"],
  ["Ugali_Sukuma.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/48/Ugali_%26_Sukuma_Wiki.jpg"],
  ["Ugali_dagaa.JPG", "https://upload.wikimedia.org/wikipedia/commons/0/06/Ugali_dagaa.JPG"],
  ["Ugali_Dagaa2.jpg", "https://upload.wikimedia.org/wikipedia/commons/9/9e/Ugali_Dagaa.jpg"],
  ["Tanzania_Ugali_Mlenda.jpg", "https://upload.wikimedia.org/wikipedia/commons/3/36/Tanzania_Food_Ugali_and_Mlenda.jpg"],
  ["Pudding_coco.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/40/Pudding-casero-de-coco-venta-aurelio-restaurante-chipiona.JPG"],
  ["Fufu_swallow.jpg", "https://upload.wikimedia.org/wikipedia/commons/0/0e/Fufu_swallow.jpg"],
  ["Chapati.jpg", "https://upload.wikimedia.org/wikipedia/commons/f/fe/2_Chapati_warm_and_ready_to_be_eaten.jpg"],
  ["Chicken_Luwombo.jpg", "https://upload.wikimedia.org/wikipedia/commons/4/4c/Chicken_Luwombo.JPG"],
  ["Peanut_stew.jpg", "https://upload.wikimedia.org/wikipedia/commons/8/8e/Peanut_stew.jpg"],
  ["Ayimolou.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/placeholder"],
  ["Riz_saka.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-riz"],
  ["Sauce_Arachide_01.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-sa1"],
  ["Sauce_Arachide_03.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-sa3"],
  ["Bean_Plantain.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-bp"],
  ["Mashed_Beans_Plantain.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-mb"],
  ["Fried_plantain.jpg", "https://upload.wikimedia.org/wikipedia/commons/6/6c/A_taste_of_Fried_Plantain.jpg"],
  ["Ngumbi.jpg", "https://upload.wikimedia.org/wikipedia/commons/3/32/Ngumbi.jpg"],
  ["Ngumbi_fried.jpg", "https://upload.wikimedia.org/wikipedia/commons/b/ba/Ngumbi%2C_fried_ants_from_Malawi_02.jpg"],
  ["Brochettes.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-br"],
  ["Bole_fish.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-bo"],
  ["Eto.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-eto"],
  ["Ugandan_Delicacy.jpg", "https://upload.wikimedia.org/wikipedia/commons/placeholder-ud"],
  ["Ice_pop.jpg", "https://upload.wikimedia.org/wikipedia/commons/2/2e/Cucumber%2C_elderflower_and_mint_ice_pop_from_Nicepops_%2818159920902%29.jpg"],
];

const search = JSON.parse(readFileSync("output/commons-depth-repair-search.json", "utf8"));
function findFull(title) {
  for (const row of search) {
    for (const r of row.results || []) {
      if (r.title === title && r.full) return r.full.split("?")[0];
    }
  }
  return null;
}
const replacements = {
  "Ayimolou.jpg": findFull("File:Ayimolou (Riz au haricot) 01.jpg"),
  "Riz_saka.jpg": findFull("File:Riz mélange haricots au saka.jpg"),
  "Sauce_Arachide_01.jpg": findFull("File:Sauce d'Arachide 01.jpg"),
  "Sauce_Arachide_03.jpg": findFull("File:Sauce d'Arachide 03.jpg"),
  "Bean_Plantain.jpg": findFull("File:Bean and Plantain Porridge.jpg"),
  "Mashed_Beans_Plantain.jpg": findFull("File:Mashed Beans with Fried Plantain and Meat.jpg"),
  "Brochettes.jpg": findFull("File:Barbecue brochettes de boeuf et poulet.jpg"),
  "Bole_fish.jpg": findFull("File:Bóóle and fish (2).jpg"),
  "Eto.jpg": findFull("File:Eto Mashed rip plantain.jpg"),
  "Ugandan_Delicacy.jpg": findFull("File:Ugandan Delicacy.jpg"),
};

const report = [];
for (const [name, src0] of jobs) {
  const src = replacements[name] || src0;
  if (!src || src.includes("placeholder")) {
    report.push({ name, ok: false, error: "missing_url" });
    continue;
  }
  try {
    const res = await fetch(src, { headers: { "User-Agent": UA, Accept: "image/*" } });
    const buf = Buffer.from(await res.arrayBuffer());
    if (res.ok && buf.length > 8000) {
      writeFileSync(resolve(dir, name), buf);
      report.push({ name, ok: true, bytes: buf.length, src });
    } else {
      report.push({ name, ok: false, status: res.status, bytes: buf.length, src });
    }
  } catch (err) {
    report.push({ name, ok: false, error: String(err), src });
  }
}
writeFileSync("output/repair-candidate-download.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.filter((r) => r.ok).length, fail: report.filter((r) => !r.ok) }, null, 2));
