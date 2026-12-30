import sharp from "sharp"; import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY; const H = { apikey: key, Authorization: `Bearer ${key}` };
const rows = await (await fetch(`${url}/rest/v1/recipes?select=slug,image_url&status=eq.published&noindex=eq.false&country=ilike.egypt&image_url=not.is.null&order=slug`, { headers: H })).json();
const dir = "output/egypt-photos-before-resize-2026-12-30"; mkdirSync(dir, { recursive: true }); const pre = `${url}/storage/v1/object/public/`; let a = 0, b = 0, n = 0;
for (const r of rows) {
  if (!r.image_url.startsWith(pre)) { console.log("not ours", r.slug, r.image_url); continue; }
  const path = r.image_url.slice(pre.length).split("?")[0]; const keep = `${dir}/${r.slug}.jpg`;
  const buf = existsSync(keep) ? readFileSync(keep) : Buffer.from(await (await fetch(r.image_url)).arrayBuffer());
  a += buf.length; if (buf.length < 130 * 1024) { b += buf.length; continue; }
  const png = (await sharp(buf).metadata()).format; const out = await sharp(buf).rotate().resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
  if (out.length > buf.length * 0.85) { b += buf.length; continue; }
  writeFileSync(keep, buf); const up = await fetch(`${url}/storage/v1/object/${path}`, { method: "POST", headers: { ...H, "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: out }); if (!up.ok) throw new Error(`${r.slug} ${up.status} ${await up.text()}`);
  b += out.length; n++; if (buf.length > 4e5) console.log(r.slug, png, Math.round(buf.length / 1024), "->", Math.round(out.length / 1024), "KB");
}
console.log("resized", n, "of", rows.length, "| page total", (a / 1048576).toFixed(1), "->", (b / 1048576).toFixed(1), "MB");
