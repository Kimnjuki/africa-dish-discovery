import sharp from "sharp"; import { mkdirSync, writeFileSync } from "node:fs";
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; mkdirSync("tmp/notes-img", { recursive: true });
const want = { "torborgee-liberia": "File:Liberian Cuisine-Torborgee.jpg", "matapa-mozambique": "File:Matapa.jpg" }; const meta = {};
for (const [slug, t] of Object.entries(want)) { const j = await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(t)}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280`, { headers: UA })).json(); const x = Object.values(j.query.pages)[0].imageinfo[0], m = x.extmetadata;
  meta[slug] = { author: (m.Artist?.value || "").replace(/<[^>]+>/g, "").trim(), license: m.LicenseShortName?.value, licenseUrl: m.LicenseUrl?.value, source: x.descriptionurl, desc: (m.ImageDescription?.value || "").replace(/<[^>]+>/g, "") };
  const r = await fetch(x.thumburl, { headers: UA }); if (!r.ok) throw new Error(slug + r.status); await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(`tmp/notes-img/${slug}.jpg`); }
writeFileSync("tmp/notes-img/meta.json", JSON.stringify(meta, null, 1)); console.log(JSON.stringify(meta, null, 1));
