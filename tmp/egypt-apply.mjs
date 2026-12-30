import { existsSync, readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };
const api = async (p, init = {}) => { const r = await fetch(`${url}/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } }); if (!r.ok) throw new Error(`${p} ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null; };
const credits = JSON.parse(readFileSync("tmp/egypt-img/final.json", "utf8"));
// Tilapia stew is not a butterflied singari, so neither recipe uses it.
delete credits["nile-perch-singari"]; delete credits["samak-singari"];
const NONE = "nile-perch-singari samak-singari areesh-cheese-with-nigella crab-sayadeya crispy-chickpeas dukkah-flatbread egyptian-goulash-sweet egyptian-lentil-dip egyptian-lentil-rice egyptian-meat-bread egyptian-okra-soup-weka egyptian-roasted-potatoes egyptian-tarb freekeh-tabbouli fresh-fava-bean-bessara ful-bil-sujuk halloumi-and-watermelon-salad kataifi-wrapped-shrimp kofta-seneya koshari-sauce-daqqa lobster-mango-salad mesh-al-areesh pumpkin-seed-tahina smoked-beet-cream steak-fries-with-trio-of-dips stuffed-artichokes turkey-hawawshi ahi-crudo-on-taameya".split(" ");
const slugs = [...Object.keys(credits), ...NONE];
if (new Set(slugs).size !== slugs.length) throw new Error("slug listed twice");
const log = "output/egypt-recipe-photos-2026-12-29.json";
const before = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")).before : await api(`rest/v1/recipes?select=slug,image_url,status,noindex&slug=in.(${slugs.join(",")})`);
if (before.length !== slugs.length) throw new Error(`missing rows: ${slugs.filter((s) => !before.some((b) => b.slug === s))}`);
const author = (a) => { let s = a.replace(/^Unknown authorUnknown author$/, "Unknown author"); let m = s.match(/^No machine-readable author provided\. (\S+?)~commonswiki assumed/); if (m) return m[1]; m = s.match(/^The original uploader was (\S+) at English Wikipedia\.?$/); if (m) return `${m[1]} (English Wikipedia)`; return s.replace(/ \(Original\) .*$/, "").trim(); };
for (const c of Object.values(credits)) { c.author = author(c.author); c.licenseUrl = c.licenseUrl ? c.licenseUrl.replace("http://", "https://").replace(/\/?(deed\.en)?$/, "/") : c.source; if (!c.author || !c.source || !c.license) throw new Error("bad credit " + JSON.stringify(c)); }
writeFileSync(log, JSON.stringify({ before, credits, removed: NONE }, null, 2));
const patch = (slug, body) => api(`rest/v1/recipes?slug=eq.${slug}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ ...body, updated_at: new Date().toISOString() }) });
for (const slug of Object.keys(credits)) {
  const path = `recipe-uploads/recipe-images/commons/${slug}.jpg`;
  await api(`storage/v1/object/${path}`, { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "31536000" }, body: readFileSync(`tmp/egypt-img/final/${slug}.jpg`) });
  const pub = `${url}/storage/v1/object/public/${path}`; const r = await fetch(pub);
  if (!r.ok || !/image\/jpeg/.test(r.headers.get("content-type"))) throw new Error(`not served: ${slug}`);
  await patch(slug, { image_url: pub });
}
for (const slug of NONE) await patch(slug, { image_url: null });
const now = await api(`rest/v1/recipes?select=slug,image_url,status,noindex&slug=in.(${slugs.join(",")})`);
const pub = now.filter((r) => r.status === "published" && !r.noindex);
console.log("new photo", now.filter((r) => /commons\//.test(r.image_url)).length, "(public", pub.filter((r) => r.image_url).length + ")", "| no photo", now.filter((r) => !r.image_url).length, "(public", pub.filter((r) => !r.image_url).length + ")");
const f = "src/lib/recipePhotoCredits.mjs"; let src = readFileSync(f, "utf8");
const add = Object.entries(credits).filter(([s]) => !src.includes(`  "${s}": {`)).map(([s, c]) => `  ${JSON.stringify(s)}: ${JSON.stringify({ author: c.author, license: c.license, licenseUrl: c.licenseUrl, source: c.source })},`).join("\n");
if (add) src = src.replace(/\r?\n};\r?\n/, `\n${add}\n};\n`);
writeFileSync(f, src); console.log("credits in file", (src.match(/^ {2}"/gm) || []).length);
for (const [s, c] of Object.entries(credits)) if (!/^https:\/\/commons/.test(c.source)) console.log("not Commons:", s, c.source);
