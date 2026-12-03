/**
 * Force-replace weak/wrong Morocco images with curated Commons File: titles.
 * node scripts/_repair-morocco-images.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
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
const UA = "AfricaDishDiscovery/1.0 (morocco-image-repair)";
const BUCKET = "recipe-uploads";

/** Authenticity QA repairs — researched Commons File titles only */
const REPAIRS = {
  "adas-lentil-stew-morocco": "File:Moroccan Lentil Soup.jpg",
  "ghriba-morocco": "File:Ghoriba ghraïba Moroccan cookie.jpg",
  "chorba-morocco": "File:Chorba frik de Tébessa.jpg",
  "raib-morocco": "File:Joghurt.jpg",
  "lben-morocco": "File:Dhallë served in Agroturizëm via Egnatia near Peqin in Albania.jpg",
  "taktouka-morocco": "File:Roasted peppers.JPG",
  "marinated-olives-morocco":
    "File:Moroccan red( Meslala)olives with preserved lemons at a market.jpg",
  "moroccan-almond-milk-morocco": "File:Home-made almond milk, November 2012.jpg",
  "moroccan-avocado-juice-morocco":
    "File:Avocado lamaw (Avocado in milk and sugar, chilled or with ice), Philippines 04.jpg",
  "moroccan-fresh-orange-juice-morocco": "File:Orange juice 1.jpg",
  "brochettes-morocco": "File:Lamb kebab skewer.jpg",
  "nous-nous-morocco": "File:Café au lait.jpg",
};

function specialFilePath(fileTitle) {
  const name = fileTitle.replace(/^File:/i, "").replace(/ /g, "_");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1600`;
}

function strip(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

async function resolveFile(fileTitle) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      titles: fileTitle,
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "1600",
    });
  try {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const text = await res.text();
    if (res.ok && !text.startsWith("You are")) {
      const data = JSON.parse(text);
      const page = Object.values(data?.query?.pages || {})[0];
      if (page?.missing != null) return { missing: true, title: fileTitle };
      if (page?.imageinfo?.[0]) {
        const info = page.imageinfo[0];
        const meta = info.extmetadata || {};
        return {
          title: page.title,
          url: info.thumburl || info.url,
          fullUrl: info.url,
          mime: info.mime,
          license: strip(meta.LicenseShortName?.value || "Wikimedia Commons"),
          artist: strip(meta.Artist?.value || info.user || ""),
        };
      }
    }
  } catch {
    /* fall through */
  }
  return {
    title: fileTitle,
    url: specialFilePath(fileTitle),
    fullUrl: specialFilePath(fileTitle).split("?")[0],
    license: "Wikimedia Commons",
    artist: "",
  };
}

async function download(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  return { buf, mime, ext };
}

async function upload(slug, file) {
  const path = `recipe-images/backfill/${slug}.${file.ext}`;
  const put = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": file.mime,
      "x-upsert": "true",
    },
    body: file.buf,
  });
  if (!put.ok) throw new Error(`upload ${put.status} ${(await put.text()).slice(0, 160)}`);
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function applyOne(recipe, fileTitle) {
  console.log(`${recipe.slug} ← ${fileTitle}`);
  let candidate = await resolveFile(fileTitle);
  await new Promise((r) => setTimeout(r, 800));
  if (candidate.missing) {
    console.log(`  API missing — trying FilePath`);
    candidate = {
      title: fileTitle,
      url: specialFilePath(fileTitle),
      fullUrl: specialFilePath(fileTitle).split("?")[0],
      license: "Wikimedia Commons",
      artist: "",
    };
  }
  let file = await download(candidate.url);
  if (!file && candidate.fullUrl) file = await download(candidate.fullUrl);
  if (!file) return { slug: recipe.slug, ok: false, reason: "download" };

  const publicUrl = await upload(recipe.slug, file);
  const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${recipe.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: publicUrl }),
  });
  if (!patch.ok) return { slug: recipe.slug, ok: false, reason: `patch ${patch.status}` };

  await fetch(
    `${url}/rest/v1/media_assets?recipe_id=eq.${recipe.id}&is_primary_thumbnail=eq.true`,
    { method: "DELETE", headers }
  );
  await fetch(`${url}/rest/v1/media_assets`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      recipe_id: recipe.id,
      file_path: publicUrl,
      media_type: "image",
      is_primary_thumbnail: true,
      credit: [candidate.artist, candidate.license, candidate.title].filter(Boolean).join(" · "),
      license_source: candidate.fullUrl || candidate.url,
    }),
  });
  console.log(`  OK`);
  return { slug: recipe.slug, ok: true, title: candidate.title, publicUrl, license: candidate.license };
}

const slugs = Object.keys(REPAIRS);
const res = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,image_url&country=eq.Morocco&slug=in.(${slugs.join(",")})&limit=50`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const recipes = await res.json();
if (!Array.isArray(recipes)) throw new Error(JSON.stringify(recipes));

const report = [];
for (const recipe of recipes) {
  try {
    report.push(await applyOne(recipe, REPAIRS[recipe.slug]));
  } catch (e) {
    report.push({ slug: recipe.slug, ok: false, reason: String(e.message || e) });
  }
}

const missing = slugs.filter((s) => !recipes.some((r) => r.slug === s));
if (missing.length) console.log("Not found in DB:", missing);

mkdirSync("output", { recursive: true });
const out = resolve("output", "morocco-image-repair.json");
writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), report }, null, 2));
console.log(
  JSON.stringify(
    {
      out,
      ok: report.filter((r) => r.ok).length,
      fail: report.filter((r) => !r.ok),
    },
    null,
    2
  )
);
