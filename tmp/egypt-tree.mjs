// List every free photo under Commons "Cuisine of Egypt" (3 levels) plus dish categories by Arabic/other names.
import { writeFileSync } from "node:fs";
const UA = "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?\d|cc-by|attribution)/i;
async function api(params) {
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", ...params }), { headers: { "User-Agent": UA } }); const d = r.ok ? await r.json() : null; if (d && !d.error) return d; } catch { /* retry */ }
    await wait(2500 * (i + 1));
  }
  return null;
}
const start = ["Cuisine of Egypt", "Egyptian cuisine", "Food of Egypt", "Street food in Egypt", "Bread of Egypt", "Breads of Egypt", "Desserts of Egypt", "Seafood of Egypt", "Drinks of Egypt", "Cheeses of Egypt", "Stuffed calamari", "Stuffed squids", "Stuffed zucchini", "Stuffed artichokes", "Stuffed potatoes", "Sayadieh", "Umm Ali", "Basbousa", "Roasted chickpeas", "Khichdi", "Couscous dishes", "Figs (food)", "Ratatouille", "Shish kebab", "Oxtail dishes", "Gravlax", "Torshi", "Güveç", "Shakshouka"];
const seen = new Set(), files = new Map(); let level = start.map((c) => `Category:${c}`);
for (let depth = 0; depth < 4 && level.length; depth++) {
  const next = [];
  for (const c of level) {
    if (seen.has(c) || seen.size > 260) continue; seen.add(c);
    let cont = {};
    for (let page = 0; page < 4; page++) {
      const d = await api({ generator: "categorymembers", gcmtitle: c, gcmtype: "file", gcmlimit: "50", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "400", ...cont });
      for (const p of Object.values(d?.query?.pages || {})) { const i = p.imageinfo?.[0], m = i?.extmetadata || {}; if (!i || !/jpeg|png|webp/.test(i.mime) || i.width < 640) continue; const license = strip(m.LicenseShortName?.value); if (!FREE.test(license)) continue; files.set(p.title, { cat: c.slice(9), src: "commons", title: p.title.slice(5), thumb: i.thumburl, full: i.url, w: i.width, h: i.height, license, licenseUrl: m.LicenseUrl?.value || "", artist: strip(m.Artist?.value).slice(0, 90), page: i.descriptionurl, desc: strip(m.ImageDescription?.value).slice(0, 160) }); }
      if (!d?.continue?.gcmcontinue) break; cont = { gcmcontinue: d.continue.gcmcontinue, continue: d.continue.continue };
    }
    if (depth < 3) { const s = await api({ list: "categorymembers", cmtitle: c, cmtype: "subcat", cmlimit: "60" }); for (const x of s?.query?.categorymembers || []) if (!/people|restaurant|history|companies|museum|market|agricult|maps|book|chef|video/i.test(x.title)) next.push(x.title); }
    await wait(150);
  }
  level = next;
}
writeFileSync("tmp/egypt-img/tree.json", JSON.stringify([...files.values()], null, 1));
const by = {}; for (const f of files.values()) (by[f.cat] ??= []).push(f.title);
for (const [c, t] of Object.entries(by)) console.log(`## ${c} (${t.length}): ${t.slice(0, 40).join(" | ")}`);
console.log("DONE", files.size);
