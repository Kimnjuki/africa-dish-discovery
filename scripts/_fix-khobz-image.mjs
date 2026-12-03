/**
 * Fix khobz (Moroccan bread) with authentic Commons image.
 * node scripts/_fix-khobz-image.mjs
 */
import { readFileSync } from "node:fs";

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
const UA = "AfricaDishDiscovery/1.0 (fix-khobz)";
const BUCKET = "recipe-uploads";

/** Moroccan round bread / khobz — Commons File titles researched from Category:Breads of Morocco */
const CANDIDATES = [
  "File:Pain marocain.jpg", // round golden crusty khobz loaves + tagine
  "File:Moroccan bread.jpg",
  "File:Fez, Morocco- Bread.jpg",
  "File:BREAD FOOR TRADITIONAL.jpg",
  "File:Batbout.jpg",
  "File:Bread Tafrnaout Morocco.jpg",
];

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
          description: strip(meta.ImageDescription?.value || "").slice(0, 220),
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
    description: "",
  };
}

async function commonsSearch(query) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrlimit: "10",
      gsrnamespace: "6",
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "1600",
    });
  try {
    const res = await fetch(api, { headers: { "User-Agent": UA } });
    const text = await res.text();
    if (!res.ok || text.startsWith("You are")) return [];
    const data = JSON.parse(text);
    return Object.values(data?.query?.pages || {})
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info) return null;
        const meta = info.extmetadata || {};
        return {
          title: p.title,
          url: info.thumburl || info.url,
          fullUrl: info.url,
          mime: info.mime,
          license: strip(meta.LicenseShortName?.value || "Wikimedia Commons"),
          artist: strip(meta.Artist?.value || info.user || ""),
          description: strip(meta.ImageDescription?.value || "").slice(0, 220),
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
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

function looksLikeBread(c) {
  const blob = `${c.title} ${c.description}`.toLowerCase();
  if (/portrait|person|player|football|mosque|map|flag|logo|actor|politician|bird|duck/.test(blob)) {
    return false;
  }
  return /(khobz|khubz|bread|pain|batbout|loaf|bakery|maroc|morocco|flatbread)/.test(blob);
}

const recipeRes = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,summary,image_url,category,ingredients&slug=eq.khobz&limit=1`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const [recipe] = await recipeRes.json();
if (!recipe) throw new Error("khobz not found");

console.log(
  JSON.stringify(
    {
      slug: recipe.slug,
      name: recipe.name,
      category: recipe.category,
      summary: (recipe.summary || "").slice(0, 280),
      before: recipe.image_url,
    },
    null,
    2
  )
);

let candidate = null;
for (const title of CANDIDATES) {
  const c = await resolveFile(title);
  await new Promise((r) => setTimeout(r, 500));
  if (c.missing) {
    console.log(`miss ${title}`);
    continue;
  }
  let file = await download(c.url);
  if (!file && c.fullUrl) file = await download(c.fullUrl);
  if (!file) {
    console.log(`download fail ${title}`);
    continue;
  }
  candidate = { ...c, file };
  break;
}

if (!candidate) {
  for (const q of [
    "khobz Morocco",
    "pain marocain",
    "Moroccan bread round",
    "khubz Maghreb",
    "Category:Breads of Morocco",
  ]) {
    const hits = await commonsSearch(q);
    await new Promise((r) => setTimeout(r, 700));
    for (const h of hits) {
      if (!looksLikeBread(h)) continue;
      const file = await download(h.url);
      if (!file) continue;
      candidate = { ...h, file };
      break;
    }
    if (candidate) break;
  }
}

if (!candidate) throw new Error("No suitable Commons bread image found");

// Versioned path so browsers/CDN don't keep a prior wrong upload at the same URL
const path = `recipe-images/backfill/${recipe.slug}-v4.${candidate.file.ext}`;
const put = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
  method: "POST",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": candidate.file.mime,
    "x-upsert": "true",
  },
  body: candidate.file.buf,
});
if (!put.ok) throw new Error(`upload ${put.status} ${(await put.text()).slice(0, 200)}`);
const publicUrl = `${url}/storage/v1/object/public/${BUCKET}/${path}`;

const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${recipe.id}`, {
  method: "PATCH",
  headers,
  body: JSON.stringify({ image_url: publicUrl }),
});
if (!patch.ok) throw new Error(`patch ${patch.status}`);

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

console.log(
  JSON.stringify(
    {
      slug: recipe.slug,
      now: publicUrl,
      source: candidate.title,
      license: candidate.license,
      description: candidate.description,
    },
    null,
    2
  )
);
