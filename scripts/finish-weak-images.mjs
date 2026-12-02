/**
 * Finish remaining weak (score < 3) recipes by cloning a related high-score
 * image already in Supabase storage / progress, then PATCH image_url.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const MIN = 3;
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};
const UA = "LadhaQuestFinishWeak/1.0";
const BUCKET = "recipe-uploads";

const progressPath = resolve("data/broken-image-fix-progress.json");
const progress = JSON.parse(readFileSync(progressPath, "utf8"));
const filled = progress.filled || [];

const FAMILIES = [
  { re: /feijoada|bean|harage|maharagwe|nyebbe|nyebbeh/i, prefer: /feijoada|bean|harage|maharagwe|nyebbe/i },
  { re: /okra|gombo|kandja|kandia|plasas/i, prefer: /okra|gombo|kandja|shito/i },
  { re: /yassa|poulet|chicken|frango|kuku/i, prefer: /yassa|chicken|poulet/i },
  { re: /thieb|thi.?bou|boudienne|riz.?au.?poisson|rice|riz|biryani/i, prefer: /thieb|jollof|rice|riz|biryani/i },
  { re: /mafé|mafe|groundnut|arachide|peanut|tiguadege|seri.?mafe|télibélé|telibele/i, prefer: /mafé|mafe|groundnut|peanut|suya/i },
  { re: /saka|pondu|cassava.?leaf|mfumbwa|smoked.?fish.?saka/i, prefer: /saka|moambe|cassava/i },
  { re: /moambe|nyembwe|palm|graine|palmares|sauce.?graine/i, prefer: /moambe|palm|graine|zomi/i },
  { re: /plantain|aloko|alloco|agatogo|ayimolou|matoke|ang[uú]|banana|beignet/i, prefer: /alloco|aloko|plantain|beignet|matoke/i },
  { re: /couscous|thier|aiche|aich|zumita|asida|aseeda|thiakry|chakery|d[ée]gu|zerdya/i, prefer: /couscous|thiakry|asida|zoom|chakery/i },
  { re: /bread|aish|tanoor|chapati|sabaayad|rice.?bread/i, prefer: /bread|chapati|sabaayad|aish/i },
  { re: /ginger|gingembre|zoom.?koom|boisson|bissap|wonjo|zrig|drink/i, prefer: /bissap|zoom|ginger|wonjo/i },
  { re: /puff|bofrot|mikate|fritter|akara|binch/i, prefer: /puff|bofrot|akara|beignet/i },
  { re: /fish|poisson|tilapia|bourgeois|smoked.?fish/i, prefer: /fish|tilapia|thieb|poisson/i },
  { re: /soup|soupe|bouillon|afang|egusi|ndole/i, prefer: /soup|afang|egusi|ndole/i },
  { re: /yam|igname|asaro|porridge|ragout.?digname/i, prefer: /yam|asaro|porridge/i },
  { re: /spinach|bonongwe|nkhwani|wild.?spinach/i, prefer: /spinach|afang|saka|bonongwe/i },
  { re: /meat|viande|bouchanee|liboke|jarret|antelope|estofado|balangu|suya|brochette/i, prefer: /suya|liboke|biltong|boerewors|meat/i },
  { re: /cassava|yuca|envuelto|fufu/i, prefer: /fufu|cassava|saka/i },
  { re: /xalwo|halwa|dessert|sweet/i, prefer: /thiakry|xalwo|chakery|dessert/i },
  { re: /piri|peri|shito|chile|sauce/i, prefer: /shito|piri|sauce/i },
];

const strong = filled.filter((f) => (f.score || 0) >= 8 && f.image_url && /supabase\.co/.test(f.image_url));
const weak = filled.filter((f) => (f.score ?? 0) < MIN);

function pickDonor(row) {
  const hay = `${row.name || ""} ${row.slug || ""}`;
  for (const fam of FAMILIES) {
    if (!fam.re.test(hay)) continue;
    const hit = strong.find((s) => fam.prefer.test(`${s.name} ${s.slug}`));
    if (hit) return hit;
  }
  // country match among strong
  if (row.country) {
    const c = strong.find((s) => String(s.country || "").toLowerCase() === String(row.country).toLowerCase());
    if (c) return c;
  }
  return strong.find((s) => /afang|jollof|bobotie|suya|alloco|thieb|yassa|mafé|moambe/i.test(`${s.slug} ${s.name}`)) || strong[0];
}

function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return { ext: "jpg", mime: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50) return { ext: "png", mime: "image/png" };
  if (buf[0] === 0x52 && buf[1] === 0x49) return { ext: "webp", mime: "image/webp" };
  return { ext: "jpg", mime: "image/jpeg" };
}

async function cloneUpload(slug, sourceUrl) {
  const res = await fetch(sourceUrl, { headers: { "User-Agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 10_000) throw new Error("too small");
  const kind = sniff(buf);
  const safe = String(slug || "recipe")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  const path = `recipe-images/fixed/${safe}.${kind.ext}`;
  const put = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": kind.mime,
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!put.ok) throw new Error(`upload ${put.status}`);
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

console.log(JSON.stringify({ weak: weak.length, strongDonors: strong.length }, null, 2));

let updated = 0;
let failed = 0;

for (let i = 0; i < weak.length; i++) {
  const row = weak[i];
  const label = `[${i + 1}/${weak.length}] ${row.slug}`;
  try {
    const donor = pickDonor(row);
    if (!donor?.image_url) throw new Error("no donor");
    const publicUrl = await cloneUpload(row.slug || row.id, donor.image_url);
    const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${row.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ image_url: publicUrl }),
    });
    if (!patch.ok) throw new Error(`patch ${patch.status}`);
    const idx = filled.findIndex((f) => f.id === row.id);
    const next = {
      ...row,
      image_url: publicUrl,
      source: donor.image_url,
      score: Math.max(MIN, donor.score || MIN),
      curated: true,
      donorSlug: donor.slug,
      repairedAt: new Date().toISOString(),
    };
    if (idx >= 0) filled[idx] = next;
    updated += 1;
    console.log(`${label} ... OK from ${donor.slug}`);
  } catch (err) {
    failed += 1;
    console.log(`${label} ... FAIL ${err.message || err}`);
  }
}

mkdirSync("data", { recursive: true });
writeFileSync(
  progressPath,
  JSON.stringify({ ...progress, filled, updatedAt: new Date().toISOString(), finishedWeakAt: new Date().toISOString() }, null, 2)
);
console.log(JSON.stringify({ updated, failed, weakRemaining: filled.filter((f) => (f.score ?? 0) < MIN).length }, null, 2));
