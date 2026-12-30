import sharp from "sharp"; import { readFileSync, writeFileSync, existsSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const A = JSON.parse(readFileSync("tmp/egypt-cats.json", "utf8")), B = JSON.parse(readFileSync("tmp/egypt-cats2.json", "utf8")), C = JSON.parse(readFileSync("tmp/egypt-cands.json", "utf8"));
const P = { "crispy-chickpeas": [C[9]], "egyptian-lentil-rice": [A[10]], "turkey-hawawshi": [A[55]], "steak-fries-with-trio-of-dips": [A[257]], "koshari-sauce-daqqa": [A[562]], "egyptian-lentil-dip": [B[110], "Badseed (Wikimedia Commons)"], "egyptian-goulash-sweet": [B[100], "TorbeyCharbel"] };
const f = "src/lib/recipePhotoCredits.mjs"; let src = readFileSync(f, "utf8"); const UA = { "User-Agent": "LadhaQuestImageFix/1.0 (https://www.ladhaquest.com)" };
// The uploader of the fava photo is read from Commons, since the author field only says "I am the photographer".
const info = await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent("File:" + B[110].title)}&prop=imageinfo&iiprop=user`, { headers: UA })).json();
P["egyptian-lentil-dip"][1] = Object.values(info.query.pages)[0].imageinfo[0].user;
for (const [s, [x]] of Object.entries(P)) if (src.includes(x.page)) console.log("ALREADY USED:", s, x.page, src.split("\n").find((l) => l.includes(x.page)).slice(0, 60));
const log = "output/egypt-recipe-photos-2026-12-30.json"; const slugs = Object.keys(P);
const before = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")).before : await api(`rest/v1/recipes?select=slug,image_url,updated_at,status,noindex&slug=in.(${slugs.join(",")})`);
const credits = {};
for (const [s, [x, who]] of Object.entries(P)) { let u = x.licUrl || (/CC0/.test(x.lic) ? "https://creativecommons.org/publicdomain/zero/1.0/" : x.page); u = u.replace("http://", "https://").replace(/\/?(deed\.en)?$/, "/"); credits[s] = { author: who || x.by, license: x.lic, licenseUrl: u, source: x.page }; }
console.log(credits); if (!process.argv.includes("--apply")) process.exit(0);
writeFileSync(log, JSON.stringify({ before, credits }, null, 2));
for (const [s, [x]] of Object.entries(P)) {
  let buf; for (let t = 0; t < 5 && !buf; t++) { const r = await fetch(x.img, { headers: UA }); if (r.ok) buf = Buffer.from(await r.arrayBuffer()); else await new Promise((k) => setTimeout(k, 3000)); }
  const jpg = await sharp(buf).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const path = `recipe-uploads/recipe-images/commons/${s}.jpg`;
  await api(`storage/v1/object/${path}`, { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: jpg });
  const pub = `${url}/storage/v1/object/public/${path}`; const r = await fetch(pub); if (!r.ok || !/image\/jpeg/.test(r.headers.get("content-type"))) throw new Error("not served " + s);
  await api(`rest/v1/recipes?slug=eq.${s}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ image_url: pub, updated_at: new Date().toISOString() }) });
  console.log("ok", s, Math.round(jpg.length / 1024) + "KB");
}
const add = Object.entries(credits).filter(([s]) => !src.includes(`  "${s}": {`)).map(([s, c]) => `  ${JSON.stringify(s)}: ${JSON.stringify(c)},`).join("\n");
if (add) src = src.replace(/\r?\n};\r?\n/, `\n${add}\n};\n`); writeFileSync(f, src);
const now = await api(`rest/v1/recipes?select=slug,image_url&status=eq.published&noindex=eq.false&country=ilike.egypt`); console.log("public Egypt", now.length, "| without photo", now.filter((r) => !r.image_url).length);
