/**
 * Upgrade dafu + tangawizi to Tanzania-specific Commons beverage photos.
 * node scripts/_fix-dafu-tangawizi-v2.mjs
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
const UA = "LadhaQuestTanzaniaImageFix/1.1";
const BUCKET = "recipe-uploads";

const FIXES = [
  {
    slug: "dafu-tanzania",
    // Authentic Zanzibar coconut water (maji ya nazi) — not a coconut palm tree
    file: "File:Coconut water - Maji ya nazi in Zanzibar.jpg",
    version: "auth-v2",
  },
  {
    slug: "tangawizi-tanzania",
    // Tanzanian ginger chai from Wiki Loves Africa
    file: "File:Ginger chai.jpg",
    version: "auth-v2",
  },
];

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
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const data = await res.json();
  const page = Object.values(data?.query?.pages || {})[0];
  if (page?.missing != null) throw new Error(`missing ${fileTitle}`);
  const info = page.imageinfo[0];
  const meta = info.extmetadata || {};
  return {
    title: page.title,
    url: info.thumburl || info.url,
    fullUrl: info.url,
    mime: info.mime,
    license: strip(meta.LicenseShortName?.value || "Wikimedia Commons"),
    artist: strip(meta.Artist?.value || info.user || ""),
    description: strip(meta.ImageDescription?.value || "").slice(0, 280),
  };
}

async function download(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  return { buf, mime: mime.startsWith("image/") ? mime : "image/jpeg", ext };
}

for (const fix of FIXES) {
  const recipeRes = await fetch(
    `${url}/rest/v1/recipes?slug=eq.${fix.slug}&select=id,slug,name,image_url&limit=1`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  );
  const [recipe] = await recipeRes.json();
  if (!recipe) throw new Error(`${fix.slug} missing`);

  const c = await resolveFile(fix.file);
  let file = await download(c.url);
  if (!file?.buf?.length) file = await download(c.fullUrl);

  const path = `recipe-images/backfill/${recipe.slug}-${fix.version}.${file.ext}`;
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

  await fetch(`${url}/rest/v1/media_assets?recipe_id=eq.${recipe.id}&is_primary_thumbnail=eq.true`, {
    method: "DELETE",
    headers,
  });
  await fetch(`${url}/rest/v1/media_assets`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      recipe_id: recipe.id,
      file_path: publicUrl,
      media_type: "image",
      is_primary_thumbnail: true,
      credit: [c.artist, c.license, c.title].filter(Boolean).join(" · "),
      license_source: c.fullUrl || c.url,
    }),
  });

  console.log(JSON.stringify({ slug: fix.slug, now: publicUrl, source: c.title, description: c.description }, null, 2));
}
