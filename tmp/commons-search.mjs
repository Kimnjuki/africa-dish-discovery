import { readFileSync, writeFileSync } from "node:fs";
// Several spellings per dish; Commons search covers titles, descriptions and categories.
const Q = {
  baklawa: ["baklawa algérienne", "baklawa Constantine", "Algerian baklava"],
  "berkoukes-m-hammer": ["berkoukes", "berkoukch", "aich Algerian dish", "mhamsa"],
  boulou: ["boulou tunisien", "boulou juif", "bollo tunisian jewish bread"],
  bourek: ["bourek algérien", "bourek Algeria", "بوراك جزائري"],
  bsissa: ["bsissa", "بسيسة"],
  "casse-croute-tunisien": ["casse-croûte tunisien", "sandwich tunisien", "Tunisian sandwich"],
  "chebakia-algerienne": ["griwech", "griouech", "قريوش"],
  doubara: ["doubara", "دوبارة"],
  ghribia: ["ghribia", "ghraiba Algeria", "غريبية"],
  harissa: ["harissa tunisienne", "harissa paste", "هريسة تونسية"],
  harqma: ["hargma", "harqma", "hergma"],
  kamounia: ["kamounia", "كمونية"],
  karantika: ["karantika", "garantita", "calentica", "كرنتيكا"],
  mafrum: ["mafrum", "mafroum", "מפרום"],
  "makroud-el-assel": ["makroud algérien", "makrout el assel", "makroud"],
  "makroud-el-louse": ["makrout el louz", "makroud louz", "مقروط اللوز"],
  makroudh: ["makroudh Kairouan", "makroudh", "مقروض"],
  malsouka: ["malsouka", "feuille de brick", "warqa pastry", "ملسوقة"],
  marqa: ["marqa Algerian stew", "couscous sauce Algeria lamb vegetables", "ragoût algérien"],
  "mechoui-mraoued": ["méchoui Algérie", "mechoui épaule agneau", "roast lamb shoulder"],
  mhadjeb: ["mhadjeb", "mahdjouba", "محاجب"],
  mloukhia: ["mloukhia tunisienne", "mloukhiya Tunisia", "ملوخية تونسية"],
  msemmen: ["msemen Algeria", "msemmen", "مسمن"],
  osbane: ["osbane", "osban", "عصبان"],
  "shorba-baida": ["chorba beida", "chorba blanche", "شوربة بيضاء"],
  "t-fina": ["tafina", "t'fina", "dafina jewish", "hamin eggs"],
  "tajine-lham": ["tajine agneau pommes de terre", "lamb potato stew", "Algerian tajine meat"],
  "tajine-mtewem": ["mtewem", "mtaouem", "المثوم"],
  "tajine-zitoun": ["tajine zitoune", "tajine zitoun", "طاجين الزيتون"],
  zrir: ["zrir", "زرير"],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const out = JSON.parse(readFileSync("tmp/commons.json","utf8"));
for (const [slug, qs] of Object.entries(Q)) {
  if (out[slug]?.length) continue; const seen = new Map();
  for (const q of qs) {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(`${q} filetype:bitmap`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280`;
    for (let i = 0; i < 6; i++) {
      const r = await fetch(u, { headers: { "User-Agent": "LadhaQuestImageCheck/1.0 (https://www.ladhaquest.com)" } });
      if (!r.ok) { const w = Number(r.headers.get("retry-after")) || 8 * (i + 1); console.log(`   (${r.status}, waiting ${w}s)`); await sleep(w * 1000); continue; }
      const j = await r.json(); if (j.error) { console.log(`   (${j.error.code}, waiting)`); await sleep(10000 * (i + 1)); continue; } const pages = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
      for (const p of pages) {
        const ii = p.imageinfo?.[0]; if (!ii || ii.width < 500) continue;
        const m = ii.extmetadata || {};
        if (!seen.has(p.title)) seen.set(p.title, { title: p.title.replace(/^File:/, ""), thumb: ii.thumburl, page: ii.descriptionurl, w: ii.width, h: ii.height, license: strip(m.LicenseShortName?.value), licenseUrl: strip(m.LicenseUrl?.value), artist: strip(m.Artist?.value), desc: strip(m.ImageDescription?.value).slice(0, 160), q });
      }
      break;
    }
    await sleep(2500);
  }
  out[slug] = [...seen.values()].slice(0, 14);
  /*saved*/ writeFileSync("tmp/commons.json", JSON.stringify(out, null, 1));
  console.log(`\n## ${slug}`); out[slug].forEach((x, i) => console.log(`${i}. ${x.title.slice(0, 70)} | ${x.license} | ${x.desc.slice(0, 90)}`));
}
writeFileSync("tmp/commons.json", JSON.stringify(out, null, 1));


