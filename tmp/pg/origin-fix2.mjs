import sharp from "sharp"; import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" };
const c = JSON.parse(readFileSync("tmp/notes-img/cands.json", "utf8")); const pick = { "benachin-meat-senegal": "File:Tiep (beef).jpg", "torborgee-liberia": "File:Cassave leaf and Fried Plantains - panoramio.jpg" }; const lines = [];
for (const [slug, t] of Object.entries(pick)) { const x = c.find((i) => i.title === t); const r = await fetch(x.img, { headers: UA }); if (!r.ok) throw new Error(t + r.status); await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(`tmp/notes-img/up-${slug}.jpg`); lines.push(`  ${JSON.stringify(slug)}: ${JSON.stringify({ author: x.by, license: x.lic, licenseUrl: x.licUrl.replace("http://", "https://").replace(/\/?$/, "/"), source: x.page })},`); }
let s = readFileSync("src/lib/recipePhotoCredits.mjs", "utf8"); if (!s.includes('"benachin-meat-senegal"')) { s = s.replace(/const CREDITS = \{\r?\n/, (m) => m + lines.join("\n") + "\n"); writeFileSync("src/lib/recipePhotoCredits.mjs", s); } console.log(lines.join("\n"));
// kanya: drop the draft made today, rename the published row instead.
const old = await (await fetch(`${url}/rest/v1/recipes?slug=eq.kanya-chad&select=id,status`, { headers: H })).json();
if (old.length === 1 && old[0].status === "published") {
  const d = await fetch(`${url}/rest/v1/recipes?slug=eq.kanya-sierra-leone&status=eq.draft&id=eq.2076686c-06e5-439c-807d-73f9fd67b36f`, { method: "DELETE", headers: H }); console.log("draft removed", d.status, (await d.json()).length);
  const r = await fetch(`${url}/rest/v1/recipes?id=eq.${old[0].id}`, { method: "PATCH", headers: H, body: JSON.stringify({ slug: "kanya-sierra-leone" }) }); console.log("renamed", r.status, (await r.text()).slice(0, 80));
}
let a = readFileSync("tmp/origin-apply.mjs", "utf8");
const rep = (x, y) => { if (a.split(x).length !== 2) throw new Error("match " + x); a = a.replace(x, () => y); };
rep('["kittley-torborgee-liberia", "torborgee-liberia"]]', '["kittley-torborgee-liberia", "torborgee-liberia"], ["benachin-meat-senegal", "up-benachin-meat-senegal"], ["torborgee-liberia", "up-torborgee-liberia"]]');
rep('for (const s of ["kanya-chad", "kittelly-liberia"', 'for (const s of ["kittelly-liberia"');
rep('"kanya-sierra-leone": { ...pubd, history', '"kanya-sierra-leone": { noindex: false, is_verified_authentic: false, updated_at: now, history');
rep('history_sources: [dfp, aye], image_url: null', 'history_sources: [dfp, aye], image_url: `${storage}/torborgee-liberia.jpg`');
rep('history_sources: [wikiT, afn], image_url: null', 'history_sources: [wikiT, afn], image_url: `${storage}/benachin-meat-senegal.jpg`');
rep('...Object.keys(R), "kanya-chad", ', '...Object.keys(R), ');
writeFileSync("tmp/origin-apply.mjs", a);
