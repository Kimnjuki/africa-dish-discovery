import { readFileSync, writeFileSync, existsSync } from "node:fs";
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
// c: Commons categories; en/fr/pt/...: Wikipedia articles whose pictures are listed
const Q = {
  "pickled-fish-south-africa": { c: ["Pickled fish", "Cuisine of South Africa", "Cape Malay cuisine"], en: ["South African pickled fish"] },
  "langouste-vanille-comoros": { c: ["Lobster dishes", "Spiny lobster dishes", "Palinuridae as food", "Lobsters as food", "Cuisine of the Comoros"], en: ["Comorian cuisine"], fr: ["Cuisine comorienne", "Langouste à la vanille"] },
  "groenboontjiebredie-south-africa": { c: ["Bredie", "Green bean dishes", "Taze fasulye", "Fasolakia", "Green bean stews", "Lamb stews"], en: ["Bredie", "Tomato bredie"], af: ["Bredie"] },
  "chebakia": { c: ["Chebakia", "Shebakia"], en: ["Shebakia"], fr: ["Chebakia"] },
  "catatos-angola": { c: ["Gonimbrasia belina as food", "Mopane worms", "Caterpillars as food", "Gonimbrasia belina", "Cuisine of Angola", "Edible caterpillars"], en: ["Gonimbrasia belina"] },
  "abula-nigeria": { c: ["Amala (food)", "Amala", "Ewedu", "Gbegiri", "Abula"], en: ["Amala (food)", "Gbegiri", "Ewedu"] },
  "bouillie-chad": { c: ["Millet porridge", "Porridges of Africa", "Cuisine of Chad", "Sorghum porridge"], en: ["Cuisine of Chad"], fr: ["Bouillie de mil", "Cuisine tchadienne"] },
  "mbesses": { c: ["Mbesses", "Mtakba", "Harcha", "Bread of Algeria", "Pastries of Algeria"], fr: ["Mbesses", "Mtekba", "Harcha", "Bradj"], en: ["Harcha"] },
  "kari-zourit-seychelles": { c: ["Octopus curry", "Cuisine of Seychelles", "Cuisine of the Seychelles", "Octopus dishes", "Cari (Réunion)"], en: ["Seychellois cuisine"] },
  "romazava-ya-kuku-comoros": { c: ["Romazava", "Cuisine of Madagascar"], en: ["Romazava"], fr: ["Romazava"] },
  "tajine-el-hout-nouadhibou-mauritania": { c: ["Fish tajines", "Tajines", "Tajine", "Fish tagines"], fr: ["Tajine"] },
  "mullah-bamia-sudan": { c: ["Cuisine of Sudan", "Okra dishes", "Bamia", "Mullah (food)"], en: ["Sudanese cuisine", "Bamia"], ar: ["ملاح"] },
  "prego-no-pão-mozambique": { c: ["Prego (sandwich)", "Prego", "Pregos", "Prego no pão"], pt: ["Prego (sanduíche)", "Prego no pão"], en: ["Prego (sandwich)", "Prego roll"] },
  "banana-stew-great-lakes": { c: ["Matoke", "Cuisine of Rwanda", "Matooke", "Cuisine of Burundi", "Plantain dishes"], en: ["Matoke", "Rwandan cuisine"] },
  "gaat-ethiopia": { c: ["Ga'at", "Genfo", "Ga'at (food)"], en: ["Ga'at"] },
  "gafanhotos-de-palmeira-angola": { c: ["Grasshoppers as food", "Ruspolia differens", "Locusts as food", "Nsenene", "Orthoptera as food", "Edible insects in Africa"], en: ["Ruspolia differens", "Nsenene"] },
  "pir-o-cape-verde": { c: ["Pirão", "Cuisine of Cape Verde"], pt: ["Pirão"], en: ["Pirão"] },
  "logala-botswana": { c: ["Tylosema esculentum", "Tylosema"], en: ["Tylosema esculentum"] },
  "mataba-comoros": { c: ["Ravitoto", "Cassava leaf dishes", "Mataba", "Matapa", "Saka-saka", "Cassava leaves as food", "Isombe"], en: ["Matapa", "Ravitoto"], fr: ["Mataba", "Ravitoto"] },
  "cuscuz-de-milho-cape-verde": { c: ["Cuscuz", "Cuscuz de milho", "Corn couscous", "Brazilian couscous"], pt: ["Cuscuz", "Cuscuz de milho"] },
  "ambrevades-au-curry-comoros": { c: ["Cajanus cajan as food", "Pigeon pea dishes", "Cajanus cajan (food)", "Pigeon peas", "Arroz con gandules"], fr: ["Pois d'Angole"], en: ["Pigeon pea"] },
  "kaak-warka": { c: ["Kaak warka", "Kaak ouarka", "Kaak el warka", "Pastries of Tunisia", "Kaak (Tunisia)"], fr: ["Kaak warka", "Kaak ouarka", "Kaak"] },
  "shiro-eritrean-chickpea": { c: ["Shiro (food)", "Shiro wat", "Shiro", "Cuisine of Eritrea"], en: ["Shiro (food)"] },
  "fakoye-mali": { c: ["Cuisine of Mali", "Fakoye", "Baobab leaf dishes"], fr: ["Fakoye", "Cuisine malienne"] },
  "wal-wal-south-sudan": { c: ["Cuisine of South Sudan", "Fava bean dishes", "Githeri", "Sorghum dishes"], en: ["South Sudanese cuisine"] },
  "sauce-darachide-fon-benin": { c: ["Cuisine of Benin", "Peanut sauce", "Peanut soups", "Mafé", "Sauce arachide", "Peanut stews"], fr: ["Mafé", "Cuisine béninoise"] },
  "lahoh-djiboutien-djibouti": { c: ["Lahoh", "Canjeero", "Lahooh"], en: ["Lahoh"], fr: ["Lahoh"] },
  "umm-ali-sudani-sudan": { c: ["Umm Ali", "Om Ali", "Umm ali"], en: ["Umm Ali"] },
  "dambou-niger": { c: ["Dambou", "Cuisine of Niger", "Dambun"], fr: ["Dambou", "Cuisine nigérienne"], en: ["Dambou", "Dambu"] },
  "to-burkina-faso": { c: ["Tô", "Tô (food)", "Cuisine of Burkina Faso"], fr: ["Tô (cuisine)", "Tô", "Cuisine burkinabè"] },
  "xima-mozambique": { c: ["Cuisine of Mozambique", "Nsima", "Ugali", "Sadza", "Xima"], pt: ["Xima", "Culinária de Moçambique"], en: ["Nsima"] },
  "rfissa-trid-chicken-morocco": { c: ["Rfissa", "Trid (food)", "Trid"], en: ["Rfissa"], fr: ["Rfissa"] },
  "kanda-ti-nyma-central-african-republic": { c: ["Cuisine of the Central African Republic", "Kanda (food)"], en: ["Cuisine of the Central African Republic"], fr: ["Cuisine centrafricaine"] },
  "tuwo-masara-nigeria": { c: ["Tuwo", "Tuwo masara", "Tuwo shinkafa", "Miyan kuka"], en: ["Tuwo masara", "Tuwo shinkafa", "Tuwon masara", "Miyan kuka"] },
  "domoda-gambia": { c: ["Domoda", "Cuisine of the Gambia", "Cuisine of Gambia", "Mafé"], en: ["Domoda", "Maafe"] },
};
const F = "tmp/third-cats.json"; const out = existsSync(F) ? JSON.parse(readFileSync(F, "utf8")) : {}; const common = { action: "query", format: "json", prop: "imageinfo", iiprop: "url|user|size|extmetadata", iiurlwidth: "1280", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription" };
for (const [slug, q] of Object.entries(Q)) {
  out[slug] ||= { done: [], items: [] };
  for (const [k, names] of Object.entries(q)) for (const n of names) {
    const id = `${k}:${n}`; if (out[slug].done.includes(id)) continue; let j; const host = k === "c" ? "commons.wikimedia.org" : `${k}.wikipedia.org`;
    const p = new URLSearchParams(k === "c" ? { ...common, generator: "categorymembers", gcmtitle: `Category:${n}`, gcmtype: "file", gcmlimit: "40" } : { ...common, generator: "images", titles: n, gimlimit: "30", redirects: "1" });
    for (let t = 0; t < 4 && !j; t++) { try { const r = await fetch(`https://${host}/w/api.php?${p}`, { headers: UA, signal: AbortSignal.timeout(15000) }); if (r.ok) { const x = await r.json(); if (!x.error) j = x; } if (!j) await wait(3000 * (t + 1)); } catch { await wait(2500); } }
    if (!j) { console.log("no answer", slug, id); continue; }
    for (const g of Object.values(j.query?.pages || {})) { const i = g.imageinfo?.[0]; if (!i || i.width < 500 || !/\.(jpe?g|png|webp)$/i.test(g.title) || !/commons/.test(i.descriptionurl) || out[slug].items.some((x) => x.page === i.descriptionurl)) continue; const m = i.extmetadata || {}; const lic = strip(m.LicenseShortName?.value); if (!/^(CC0|CC BY|Public domain|PD)/i.test(lic)) continue; let by = strip(m.Artist?.value); if (!by || by.length > 60 || /unknown/i.test(by)) by = i.user; out[slug].items.push({ title: g.title.replace(/^[^:]+:/, ""), img: i.thumburl || i.url, page: i.descriptionurl, by, lic, licUrl: m.LicenseUrl?.value || "", desc: strip(m.ImageDescription?.value).slice(0, 110), q: id }); }
    out[slug].done.push(id); writeFileSync(F, JSON.stringify(out)); await wait(400);
  }
  console.log(`## ${slug} ${out[slug].items.length}`); out[slug].items.forEach((x, n) => console.log(`  ${n} [${x.q}] ${x.title} | ${x.desc}`));
}
