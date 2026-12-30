// Moves Wikimedia-hotlinked photos on public recipes to our storage, with credits. Resumable: state in tmp/wm-host-state.json
import sharp from "sharp"; import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => String(s || "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
const SF = "tmp/wm-host-state.json"; const S = existsSync(SF) ? JSON.parse(readFileSync(SF, "utf8")) : { rows: null, info: {}, done: {} }; const save = () => writeFileSync(SF, JSON.stringify(S));
if (!S.rows) { let all = []; for (let o = 0; ; o += 1000) { const p = await api(`rest/v1/recipes?select=id,slug,name,country,image_url,updated_at&status=eq.published&noindex=eq.false&image_url=not.is.null&order=slug&limit=1000&offset=${o}`); all.push(...p); if (p.length < 1000) break; } S.rows = all.filter((r) => /wikimedia\.org/.test(r.image_url)); save(); writeFileSync("output/wikimedia-hotlinked-photos-before-2026-12-30.json", JSON.stringify(S.rows, null, 2)); }
const norm = (s) => s.replace(/_/g, " ").normalize("NFC");
for (const r of S.rows) { const parts = decodeURIComponent(new URL(r.image_url).pathname).split("/"); r.file = parts.includes("thumb") ? parts[parts.length - 2] : parts[parts.length - 1]; }
const need = S.rows.filter((r) => !S.info[r.slug]);
for (let i = 0; i < need.length; i += 25) {
  const chunk = need.slice(i, i + 25); let j;
  for (let t = 0; t < 6 && !j; t++) { try { const body = new URLSearchParams({ action: "query", format: "json", titles: chunk.map((r) => "File:" + r.file).join("|"), redirects: "1", prop: "imageinfo", iiprop: "url|user|size|mime|extmetadata", iiurlwidth: "1280", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Restrictions" }); const x = await (await fetch("https://commons.wikimedia.org/w/api.php", { method: "POST", headers: UA, body, signal: AbortSignal.timeout(40000) })).json(); if (!x.error) j = x; else await wait(4000); } catch { await wait(4000); } }
  if (!j) { console.log("batch failed", i); continue; }
  const map = {}; for (const m of [...(j.query.normalized || []), ...(j.query.redirects || [])]) map[norm(m.from)] = norm(m.to); const pages = {}; for (const p of Object.values(j.query.pages)) pages[norm(p.title)] = p;
  for (const r of chunk) { let t = norm("File:" + r.file); for (let k = 0; k < 3 && map[t]; k++) t = map[t]; const ii = pages[t]?.imageinfo?.[0]; if (!ii) { console.log("NO INFO", r.slug, r.file); continue; } const m = ii.extmetadata || {}; const lic = strip(m.LicenseShortName?.value); let lu = m.LicenseUrl?.value || ii.descriptionurl; if (lu !== ii.descriptionurl) lu = lu.replace("http://", "https://").replace(/\/?(deed\.[a-z-]+)?$/, "/"); let by = strip(m.Artist?.value); if (!by || by.length > 60 || (/unknown/i.test(by) && ii.user)) by = ii.user; S.info[r.slug] = { thumb: ii.thumburl || ii.url, mime: ii.mime, credit: { author: by, license: lic, licenseUrl: lu, source: ii.descriptionurl } }; }
  save(); await wait(1000);
}
const lics = {}; for (const r of S.rows) { const l = S.info[r.slug]?.credit.license || "none"; lics[l] = (lics[l] || 0) + 1; } console.log("rows", S.rows.length, "info", Object.keys(S.info).length, lics);
const free = (l) => /^(CC0|CC BY(-SA)? |CC BY(-SA)?$|Public domain|PD|Attribution|FAL|GFDL|No restrictions|Copyrighted free use)/i.test(l);
for (const r of S.rows) { const c = S.info[r.slug]?.credit; if (c && !free(c.license)) console.log("CHECK LICENCE", r.slug, JSON.stringify(c)); }
if (!process.argv.includes("--apply")) process.exit(0);
mkdirSync("tmp/wm-thumbs", { recursive: true }); let n = 0, bytes = 0;
for (const r of S.rows) {
  const I = S.info[r.slug]; if (!I || S.done[r.slug] || !free(I.credit.license)) continue;
  let buf; for (let t = 0; t < 8 && !buf; t++) { try { const x = await fetch(I.thumb, { headers: UA, signal: AbortSignal.timeout(60000) }); if (x.ok) buf = Buffer.from(await x.arrayBuffer()); else { const ra = Number(x.headers.get("retry-after")) || 0; console.log("retry", r.slug, x.status, ra); await wait(Math.min(Math.max(ra * 1000, 5000 * (t + 1)), 90000)); } } catch (e) { console.log("retry", r.slug, e.message); await wait(5000); } }
  if (!buf) { console.log("SKIP", r.slug); continue; }
  try {
    const out = await sharp(buf).rotate().flatten({ background: "#fff" }).resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
    const ascii = r.slug.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9-]/gi, "-"); const path = `recipe-uploads/recipe-images/commons/${ascii}.jpg`;
    await api(`storage/v1/object/${path}`, { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: out });
    const pub = `${url}/storage/v1/object/public/${path}`; const chk = await fetch(pub); if (!chk.ok) throw new Error("not served");
    await api(`rest/v1/recipes?id=eq.${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ image_url: pub, updated_at: new Date().toISOString() }) });
    writeFileSync(`tmp/wm-thumbs/${ascii}.jpg`, out); S.done[r.slug] = { pub, kb: Math.round(out.length / 1024) }; save(); n++; bytes += out.length; if (n % 20 === 0) console.log("moved", n);
  } catch (e) { console.log("FAILED", r.slug, e.message); }
  await wait(700);
}
const f = "src/lib/recipePhotoCredits.mjs"; let src = readFileSync(f, "utf8"); const add = Object.keys(S.done).filter((s) => !src.includes(`  "${s}": {`)).map((s) => `  ${JSON.stringify(s)}: ${JSON.stringify(S.info[s].credit)},`); if (add.length) { src = src.replace(/\r?\n};\r?\n/, `\n${add.join("\n")}\n};\n`); writeFileSync(f, src); }
console.log("DONE moved now", n, "total", Object.keys(S.done).length, "of", S.rows.length, "MB", (bytes / 1e6).toFixed(1), "credits added", add.length);
