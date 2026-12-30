import sharp from "sharp"; import { readFileSync, writeFileSync, existsSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const DIR = "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Downloads-africa-dish-discovery-main/assets/";
const slugs = process.argv.slice(2).filter((a) => !a.startsWith("--")); const rows = await api(`rest/v1/recipes?select=id,slug,name,status,noindex,image_url&slug=in.(${slugs.map((s) => `"${s}"`).map(encodeURIComponent).join(",")})`);
console.log("rows", rows.length, "of", slugs.length); const log = "output/recipe-illustrations-before-2026-12-30.json"; const prev = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
writeFileSync(log, JSON.stringify([...prev, ...rows.filter((r) => !prev.some((p) => p.id === r.id))], null, 2));
// IPTC "digital source type" marks the file itself as AI-generated.
const xmp = Buffer.from(`http://ns.adobe.com/xap/1.0/\0<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`, "utf8");
const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (xmp.length + 2) >> 8, (xmp.length + 2) & 255]), xmp]);
for (const r of rows) {
  const src = [`${DIR}${r.slug}-2.jpg`, `${DIR}${r.slug}.jpg`].find(existsSync); if (!src) { console.log("NO FILE", r.slug); continue; }
  const j = await sharp(src).resize(1000, 750, { fit: "cover" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer(); const out = Buffer.concat([j.subarray(0, 2), app1, j.subarray(2)]); await sharp(out).metadata();
  const ascii = r.slug.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); const path = `recipe-uploads/recipe-images/illustrations/${ascii}.jpg`;
  await api(`storage/v1/object/${path}`, { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: out });
  const pub = `${url}/storage/v1/object/public/${path}`; if (!(await fetch(pub)).ok) throw new Error("not served " + r.slug);
  await api(`rest/v1/recipes?id=eq.${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ image_url: pub, updated_at: new Date().toISOString() }) }); console.log("ok", r.slug, Math.round(out.length / 1024) + "KB");
}
