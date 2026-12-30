import { readFileSync, writeFileSync, existsSync } from "node:fs";
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
// c: Commons categories; en/fr/pt/...: Wikipedia articles whose pictures are listed
const Q = {
  "langouste-vanille-comoros": { c: ["Lobster dishes of Madagascar", "Lobster dishes of France", "Lobster dishes of India", "Grilled lobster"] },
  "groenboontjiebredie-south-africa": { c: ["Green bean stew", "Lamb stew", "Green bean dishes of Turkey", "Green beans in Egypt", "Green beans in Algeria", "Green bean soup", "Green beans in Morocco"] },
  "prego-no-pão-mozambique": { c: ["Sandwiches of Portugal", "Beef sandwiches", "Steak sandwiches (Australia)"] },
  "pickled-fish-south-africa": { c: ["Escabeche", "Escabeche-like dishes", "Fish curries"] },
  "kari-zourit-seychelles": { c: ["Octopus dishes of India", "Octopus dishes by country", "Octopus dishes of Tunisia", "Octopus dishes of Portugal", "Cuisine of Réunion", "Cuisine of Mauritius"] },
  "tajine-el-hout-nouadhibou-mauritania": { c: ["Cuisine of Mauritania", "Tajines in an unknown location", "Tajines in France", "Tajines in Marocco", "Fish dishes of Morocco", "Fish dishes of Tunisia"] },
  "sauce-darachide-fon-benin": { c: ["Peanut soup"] },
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
