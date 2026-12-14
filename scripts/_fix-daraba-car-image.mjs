/**
 * Replace wrong daraba-car hero image (tiger) with authentic Chadian sauce gombo /
 * daraba-style okra sauce photo from Wikimedia Commons.
 *
 * Usage: node scripts/_fix-daraba-car-image.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const key = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").replace(
  /^["']|["']$/g,
  ""
);
if (!url || !key) {
  console.error("Missing SUPABASE_URL / service key in .env");
  process.exit(1);
}

const UA = "LadhaQuestDarabaImage/1.0 (www.ladhaquest.com; image replacement)";
const SLUG = "daraba-car";

/** Prefer Chadian sauce-gombo / kissar plating — closest authentic daraba visual. */
const CANDIDATES = [
  "File:Plat sauce gombo servi avec de galette ou kisar.jpg",
  'File:Boule avec sauce de gombo sec en plus "cawal" (Tchad).jpg',
  "File:Boule à base du sorgho rouge avec une sauce du gombo.jpg",
  "File:Boule avec sauce de gombo sec en plus \"cawal\" (Tchad)1.jpg",
  "File:PLAT DE SAUCE GOMBO (1).jpg",
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolveFile(title) {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|mime|size&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const text = await res.text();
  if (text.startsWith("You are") || text.includes("rate limit")) {
    console.warn("rate-limited for", title);
    return null;
  }
  const data = JSON.parse(text);
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || page.missing != null || !page.imageinfo?.[0]) return null;
  const ii = page.imageinfo[0];
  const mime = String(ii.mime || "");
  if (!mime.startsWith("image/")) return null;
  const desc = String(ii.extmetadata?.ImageDescription?.value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  const license = ii.extmetadata?.LicenseShortName?.value || "";
  return {
    title: page.title,
    url: ii.url,
    mime,
    width: ii.width,
    height: ii.height,
    desc,
    license,
  };
}

const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchRows(table) {
  const res = await fetch(
    `${url}/rest/v1/${table}?select=id,slug,name,country,image_url&or=(slug.eq.${SLUG},slug.ilike.*daraba*)&limit=20`,
    { headers }
  );
  if (!res.ok) throw new Error(`${table} ${res.status} ${await res.text()}`);
  return res.json();
}

console.log("Looking up live rows…");
const recipes = await fetchRows("recipes");
let dishes = [];
try {
  dishes = await fetchRows("dishes");
} catch (e) {
  console.warn("dishes lookup skipped:", e.message);
}
console.log(
  "recipes:",
  recipes.map((r) => ({ slug: r.slug, name: r.name, image: r.image_url }))
);
console.log(
  "dishes:",
  dishes.map((r) => ({ slug: r.slug, name: r.name, image: r.image_url }))
);

const target = recipes.find((r) => r.slug === SLUG) || recipes[0];
if (!target) {
  console.error("No daraba recipe found");
  process.exit(1);
}
console.log("Target:", target.slug, target.name, "←", target.image_url);

let candidate = null;
for (const t of CANDIDATES) {
  console.log("try", t);
  candidate = await resolveFile(t);
  await sleep(1100);
  if (candidate) {
    console.log(
      "resolved",
      candidate.title,
      `${candidate.width}x${candidate.height}`,
      candidate.license,
      candidate.desc
    );
    break;
  }
}
if (!candidate) {
  console.error("No Commons file resolved");
  process.exit(1);
}

const img = await fetch(candidate.url, { headers: { "User-Agent": UA } });
if (!img.ok) throw new Error(`download ${img.status}`);
const buf = Buffer.from(await img.arrayBuffer());
const mime = (img.headers.get("content-type") || candidate.mime || "image/jpeg").split(";")[0];
const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
const objectPath = `recipe-images/central-africa/${SLUG}.${ext}`;

console.log("Uploading", objectPath, buf.length, "bytes");
const put = await fetch(`${url}/storage/v1/object/recipe-uploads/${objectPath}`, {
  method: "POST",
  headers: {
    ...headers,
    "Content-Type": mime,
    "x-upsert": "true",
  },
  body: buf,
});
if (!put.ok) throw new Error(`upload ${put.status} ${await put.text()}`);
const publicUrl = `${url}/storage/v1/object/public/recipe-uploads/${objectPath}`;

async function patchImage(table, id) {
  const res = await fetch(`${url}/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ image_url: publicUrl }),
  });
  if (!res.ok) throw new Error(`patch ${table} ${res.status} ${await res.text()}`);
  console.log("patched", table, id);
}

await patchImage("recipes", target.id);

// Same dish, sibling country page — keep visuals consistent.
const chad = recipes.find((r) => r.slug === "daraba-chad");
if (chad) await patchImage("recipes", chad.id);

const dishMatch =
  dishes.find((d) => d.slug === SLUG) ||
  dishes.find((d) => String(d.slug || "").includes("daraba"));
if (dishMatch) await patchImage("dishes", dishMatch.id);

console.log("OK", publicUrl);
console.log("source", candidate.title, candidate.license);
