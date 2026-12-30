import { readFileSync, writeFileSync } from "node:fs";
// [categories], [file-name prefixes] — neither uses the search backend.
const Q = {
  boulou: [["Boulou", "Bollo (bread)"], ["Boulou"]],
  bsissa: [["Bsissa"], ["Bsissa", "Bssissa", "بسيسة"]],
  "chebakia-algerienne": [["Griwech", "Griouech", "Chebakia"], ["Griwech", "Griouech", "Griweche", "Griwech"]],
  harissa: [["Harissa", "Harissa (sauce)", "Harissa of Tunisia"], ["Harissa"]],
  harqma: [["Hergma", "Hargma"], ["Hergma", "Hargma", "Harqma"]],
  kamounia: [["Kamounia"], ["Kamounia", "Kammounia", "Kamouneya", "كمونية"]],
  "makroud-el-assel": [["Makroudh", "Makroud", "Makrout"], ["Makroud", "Makrout", "Maqrout"]],
  malsouka: [["Malsouka", "Brick (pastry)", "Brik", "Warqa"], ["Malsouka", "Malsouqa", "Feuille de brick", "Feuilles de brick", "Warka"]],
  marqa: [["Stews of Algeria", "Cuisine of Algeria"], ["Marqa", "Marka "]],
  "mechoui-mraoued": [["Mechoui", "Méchoui"], ["Mechoui", "Méchoui"]],
  mloukhia: [["Mloukhia", "Mulukhiyah", "Mulukhiyah in Tunisia"], ["Mloukhia", "Mloukhiya", "Mloukia", "Mouloukhia", "ملوخية"]],
  msemmen: [["Msemen", "M'semen", "Msemmen"], ["Msemen", "Msemmen", "M'semen", "Mssemen"]],
  "shorba-baida": [["Chorba"], ["Chorba"]],
  "tajine-lham": [["Tajine in Algeria", "Tajines of Algeria"], ["Tajine", "Tadjine"]],
  "tajine-mtewem": [["Mtewem"], ["Mtewem", "Mtaouem", "M'tewem", "Mthewem", "Metaouam"]],
  "tajine-zitoun": [["Tajine zitoune"], ["Tajine zit", "Tajine aux olives", "Tadjine zit"]],
  zrir: [["Zrir"], ["Zrir"]],
  "berkoukes-m-hammer": [["Berkoukes"], ["Berkoukes", "Berkoukech", "Barkoukech", "Aich "]],
  "t-fina": [["Dafina", "Hamin", "Tafina"], ["Dafina", "Tafina", "Skhina"]],
};
const API = "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
async function call(q) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(API + q, { headers: { "User-Agent": "LadhaQuestImageCheck/1.0 (https://www.ladhaquest.com)" } });
    const j = r.ok ? await r.json() : { error: { code: r.status } };
    if (!j.error) return Object.values(j.query?.pages || {});
    await sleep((Number(r.headers.get("retry-after")) || 5 * (i + 1)) * 1000);
  }
  console.log("   FAILED", decodeURIComponent(q).slice(0, 80));
  return [];
}
const all = JSON.parse(readFileSync("tmp/commons.json", "utf8"));
for (const [slug, [cats, prefixes]] of Object.entries(Q)) {
  const seen = new Map();
  const reqs = [...cats.map((c) => `generator=categorymembers&gcmtype=file&gcmlimit=30&gcmtitle=${encodeURIComponent(`Category:${c}`)}`), ...prefixes.map((p) => `generator=allimages&gailimit=15&gaiprefix=${encodeURIComponent(p)}`)];
  for (const q of reqs) {
    for (const p of await call(q)) {
      const ii = p.imageinfo?.[0];
      if (!ii || ii.width < 600 || !/jpeg|png|webp/.test(ii.mime) || seen.has(p.title)) continue;
      const m = ii.extmetadata || {};
      seen.set(p.title, { title: p.title.replace(/^File:/, ""), thumb: ii.thumburl, page: ii.descriptionurl, w: ii.width, h: ii.height, license: strip(m.LicenseShortName?.value), licenseUrl: strip(m.LicenseUrl?.value), artist: strip(m.Artist?.value), desc: strip(m.ImageDescription?.value).slice(0, 160) });
    }
    await sleep(600);
  }
  const old = (all[slug] || []).filter((x) => !seen.has(`File:${x.title}`));
  all[slug] = [...seen.values(), ...old];
  writeFileSync("tmp/commons.json", JSON.stringify(all, null, 1));
  console.log(`\n## ${slug} (${all[slug].length})`);
  all[slug].slice(0, 24).forEach((x, i) => console.log(`${i}. ${x.title.slice(0, 75)} | ${x.license} | ${x.desc.slice(0, 70)}`));
}
