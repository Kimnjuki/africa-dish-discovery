import { readFileSync, writeFileSync, existsSync } from "node:fs";
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const Q = {
  "pickled-fish-south-africa": ["pickled fish South Africa", "curried pickled fish Cape Malay", "pickled fish curry"],
  "langouste-vanille-comoros": ["langouste vanille", "langouste plat sauce", "spiny lobster dish sauce", "lobster vanilla"],
  "groenboontjiebredie-south-africa": ["green bean bredie", "green bean stew lamb", "bredie", "green beans lamb stew potatoes", "taze fasulye etli"],
  "chebakia": ["chebakia", "chebbakia Morocco"],
  "catatos-angola": ["catatos Angola", "mopane worms fried", "caterpillars fried dish", "chenilles plat"],
  "abula-nigeria": ["abula amala gbegiri ewedu", "amala ewedu gbegiri", "amala and ewedu"],
  "bouillie-chad": ["bouillie de mil", "millet porridge Africa", "bouillie mil", "sorghum porridge"],
  "mbesses": ["mbesses", "mtekba", "mbessess semolina", "harcha", "kesra rakhsis"],
  "kari-zourit-seychelles": ["octopus curry Seychelles", "octopus curry", "cari zourite", "curry poulpe coco"],
  "romazava-ya-kuku-comoros": ["romazava", "romazava poulet", "chicken cassava leaves stew"],
  "tajine-el-hout-nouadhibou-mauritania": ["tajine poisson", "fish tagine", "tajine hout"],
  "mullah-bamia-sudan": ["mullah bamia Sudan", "Sudanese okra stew", "okra lamb stew", "bamia Sudan", "mullah Sudan food"],
  "prego-no-pão-mozambique": ["prego no pão", "prego steak sandwich Portugal", "prego sandwich"],
  "banana-stew-great-lakes": ["matoke stew", "green banana stew", "plantain stew Rwanda", "igitoki", "matoke beef"],
  "gaat-ethiopia": ["ga'at porridge", "genfo Ethiopia", "genfo", "gaat Eritrea"],
  "gafanhotos-de-palmeira-angola": ["fried grasshoppers dish", "nsenene", "fried locusts food", "grasshoppers eaten Uganda"],
  "pir-o-cape-verde": ["pirão", "pirão de peixe", "pirao"],
  "logala-botswana": ["Tylosema esculentum", "marama bean", "gemsbok bean"],
  "mataba-comoros": ["mataba Comores", "matapa cassava leaves coconut", "ravitoto coco", "cassava leaves coconut stew", "feuilles de manioc plat"],
  "cuscuz-de-milho-cape-verde": ["cuscuz de milho", "cuscuz Cabo Verde", "cuscuz"],
  "ambrevades-au-curry-comoros": ["pigeon pea curry", "ambrevade", "pigeon peas coconut", "mbaazi wa nazi", "cajanus cajan dish"],
  "kaak-warka": ["kaak warka", "kaak ouarka", "kaak Tunisie", "kaak el warka Zaghouan"],
  "shiro-eritrean-chickpea": ["shiro Eritrea", "shiro wat", "shiro Ethiopian food"],
  "fakoye-mali": ["fakoye", "fakohoye", "sauce feuilles baobab", "sauce feuille Mali"],
  "wal-wal-south-sudan": ["wal wal South Sudan", "South Sudan food beans", "South Sudanese cuisine", "sorghum balls beans", "boiled fava beans dish"],
  "sauce-darachide-fon-benin": ["sauce arachide", "sauce arachide Bénin", "peanut sauce Benin", "azindessi"],
  "lahoh-djiboutien-djibouti": ["lahoh", "canjeero", "laxoox", "anjero Somali"],
  "umm-ali-sudani-sudan": ["umm ali dessert", "om ali", "Umm Ali Egyptian bread pudding"],
  "dambou-niger": ["dambou Niger", "dambou moringa", "dambou"],
  "to-burkina-faso": ["tô Burkina Faso", "tô sauce gombo", "to Burkina plat", "saghbo"],
  "xima-mozambique": ["xima Moçambique", "nsima", "ugali", "sadza"],
  "rfissa-trid-chicken-morocco": ["rfissa", "trid Morocco"],
  "kanda-ti-nyma-central-african-republic": ["kanda Centrafrique", "boulettes courge", "meatballs peanut sauce", "egusi pumpkin seed balls", "meatballs sauce Africa"],
  "tuwo-masara-nigeria": ["tuwo masara", "tuwo", "tuwon masara miyan kuka"],
  "domoda-gambia": ["domoda", "domoda Gambia", "mafé peanut stew"],
};
const F = "tmp/third-cands.json"; const out = existsSync(F) ? JSON.parse(readFileSync(F, "utf8")) : {};
for (const [slug, qs] of Object.entries(Q)) {
  out[slug] ||= { done: [], items: [] };
  for (const q of qs) {
    if (out[slug].done.includes(q)) continue; let j;
    for (let t = 0; t < 4 && !j; t++) { try { const p = new URLSearchParams({ action: "query", format: "json", generator: "search", gsrnamespace: "6", gsrlimit: "12", gsrsearch: `${q} filetype:bitmap`, prop: "imageinfo", iiprop: "url|user|size|extmetadata", iiurlwidth: "1280", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription" }); const r = await fetch(`https://commons.wikimedia.org/w/api.php?${p}`, { headers: UA, signal: AbortSignal.timeout(25000) }); if (r.ok) { const x = await r.json(); if (!x.error) j = x; } if (!j) await wait(4000 * (t + 1)); } catch { await wait(4000); } }
    if (!j) { console.log("no answer", slug, q); continue; }
    for (const p of Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index)) { const i = p.imageinfo?.[0]; if (!i || i.width < 500 || out[slug].items.some((x) => x.page === i.descriptionurl)) continue; const m = i.extmetadata || {}; const lic = strip(m.LicenseShortName?.value); if (!/^(CC0|CC BY|Public domain|PD)/i.test(lic)) continue; let by = strip(m.Artist?.value); if (!by || by.length > 60 || /unknown/i.test(by)) by = i.user; out[slug].items.push({ title: p.title.replace("File:", ""), img: i.thumburl || i.url, page: i.descriptionurl, by, lic, licUrl: m.LicenseUrl?.value || "", desc: strip(m.ImageDescription?.value).slice(0, 140), q }); }
    out[slug].done.push(q); writeFileSync(F, JSON.stringify(out)); await wait(1200);
  }
  console.log(slug, out[slug].items.length);
}
