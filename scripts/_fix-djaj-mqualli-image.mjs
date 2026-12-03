/**
 * Replace wrong football-player Wikimedia image on djaj-mqualli
 * with authentic chicken tagine (lemon/olives) from Commons.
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
const UA = "AfricaDishDiscovery/1.0 (fix-djaj-mqualli)";
const BUCKET = "recipe-uploads";
const FILE = "File:Tajine de poulet aux olives (Maroc).jpg";

function specialFilePath(fileTitle) {
  const name = fileTitle.replace(/^File:/i, "").replace(/ /g, "_");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1600`;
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
      if (page?.imageinfo?.[0]) {
        const info = page.imageinfo[0];
        const meta = info.extmetadata || {};
        const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").trim();
        return {
          title: page.title,
          url: info.thumburl || info.url,
          fullUrl: info.url,
          mime: info.mime,
          license: strip(meta.LicenseShortName?.value || "CC BY-SA"),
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
  if (!res.ok) throw new Error(`download ${res.status}`);
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/")) throw new Error(`not image: ${mime}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error("too small");
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  return { buf, mime, ext };
}

const recipeRes = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,image_url&slug=eq.djaj-mqualli&limit=1`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const [recipe] = await recipeRes.json();
if (!recipe) throw new Error("djaj-mqualli not found");

console.log("before:", recipe.image_url);

const candidate = await resolveFile(FILE);
const file = await download(candidate.url);
const path = `recipe-images/backfill/${recipe.slug}.${file.ext}`;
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
      was: recipe.image_url,
      now: publicUrl,
      source: candidate.title,
      license: candidate.license,
    },
    null,
    2
  )
);
