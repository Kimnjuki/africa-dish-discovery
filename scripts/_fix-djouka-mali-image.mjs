/**
 * Replace wrong djouka-mali hero (Miss Côte d'Ivoire portrait) with authentic
 * steamed fonio dish photo from Wikimedia Commons.
 *
 * Usage: node scripts/_fix-djouka-mali-image.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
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

const UA = "LadhaQuestDjoukaImage/1.0 (www.ladhaquest.com; image replacement)";
const SLUG = "djouka-mali";

/** Steamed fonio plating — djouka is fonio + peanut; no Commons djouka photo exists. */
const CANDIDATES = [
  "File:Fonio couscous served at the Restaurant du Fonio in Natitingou, Benin - 55015102555.jpg",
  "File:Fonio royal au poulet doré.jpg",
  "File:Acha (Fonio).jpg",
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
    .slice(0, 220);
  const license = ii.extmetadata?.LicenseShortName?.value || "";
  return {
    title: page.title,
    url: ii.url.split("?")[0],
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
    `${url}/rest/v1/${table}?select=id,slug,name,country,image_url&or=(slug.eq.${SLUG},slug.ilike.*djouka*)&limit=20`,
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
  console.error("No djouka recipe found");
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

// New path busts CDN/browser caches that still hold the pageant photo.
const objectPath = `recipe-images/sahel/${SLUG}.${ext}`;
const legacyPath = `recipe-images/fixed/${SLUG}.${ext}`;

async function upload(path) {
  console.log("Uploading", path, buf.length, "bytes");
  const put = await fetch(`${url}/storage/v1/object/recipe-uploads/${path}`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": mime,
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!put.ok) throw new Error(`upload ${path} ${put.status} ${await put.text()}`);
}

await upload(objectPath);
await upload(legacyPath);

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

for (const r of recipes) {
  if (r.id !== target.id && String(r.slug || "").includes("djouka")) {
    await patchImage("recipes", r.id);
  }
}

for (const d of dishes) {
  if (String(d.slug || "").includes("djouka")) {
    await patchImage("dishes", d.id);
  }
}

// Patch prerender shell OG/Twitter/schema image URLs (object URL — render transform was 403).
const shellPath = resolve("public/recipe/djouka-mali/index.html");
if (existsSync(shellPath)) {
  let html = readFileSync(shellPath, "utf8");
  html = html.replace(
    /https:\/\/[^"'\\\s]+\/recipe-uploads\/recipe-images\/fixed\/djouka-mali\.jpg(?:\?[^"'\\\s]*)?/g,
    publicUrl
  );
  html = html.replace(/(property="og:image" content=")[^"]+(")/, `$1${publicUrl}$2`);
  html = html.replace(/(name="twitter:image" content=")[^"]+(")/, `$1${publicUrl}$2`);
  writeFileSync(shellPath, html);
  console.log("patched shell", shellPath);
}

console.log("OK", publicUrl);
console.log("source", candidate.title, candidate.license);
