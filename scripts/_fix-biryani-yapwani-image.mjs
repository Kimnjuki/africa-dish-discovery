/**
 * Fix biryani-yapwani-tanzania: Unsplash spaghetti mistaken for coastal biryani.
 * Prefer Tanzanian Commons biryani/pilau stills.
 *
 * node scripts/_fix-biryani-yapwani-image.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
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
const UA = "LadhaQuestBiryaniFix/1.0 (www.ladhaquest.com)";
const BUCKET = "recipe-uploads";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATES = [
  "File:Chicken Biriani with onion slices and Lettuce.JPG",
  "File:Biryani ya Nyama ya Ng'ombe.jpg",
  "File:Mutton Biriani with sliced onion rings and lettuce.JPG",
  "File:African Food - Pilau.JPG",
  "File:Traditional Tanzanian food - pilau kuku, mishkaki, ndizi, &c..JPG",
  "File:Pilau, Samosa,Fried Mutton and Kachumbari (Mombasa Island).JPG",
  "File:Food Kenya Pilau.jpg",
  "File:Swahili Pilau.jpg",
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
  const text = await res.text();
  if (!res.ok || text.startsWith("You are")) return { missing: true, title: fileTitle };
  const data = JSON.parse(text);
  const page = Object.values(data?.query?.pages || {})[0];
  if (page?.missing != null) return { missing: true, title: fileTitle };
  const info = page?.imageinfo?.[0];
  if (!info) return { missing: true, title: fileTitle };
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
  if (!res.ok) return null;
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 12_000) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  return { buf, mime, ext };
}

const recipeRes = await fetch(
  `${url}/rest/v1/recipes?slug=eq.biryani-yapwani-tanzania&select=id,slug,name,summary,image_url,country&limit=1`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const [recipe] = await recipeRes.json();
if (!recipe) throw new Error("biryani-yapwani-tanzania not found");

console.log(
  JSON.stringify(
    {
      slug: recipe.slug,
      name: recipe.name,
      summary: recipe.summary,
      before: recipe.image_url,
    },
    null,
    2
  )
);

let candidate = null;
for (const title of CANDIDATES) {
  const c = await resolveFile(title);
  await sleep(400);
  if (c.missing) {
    console.log("miss", title);
    continue;
  }
  const blob = `${c.title} ${c.description}`.toLowerCase();
  if (/spaghetti|pasta|noodle|portrait|map|logo/.test(blob)) {
    console.log("reject", title);
    continue;
  }
  let file = await download(c.url);
  if (!file && c.fullUrl) file = await download(c.fullUrl);
  if (!file) {
    console.log("download fail", title);
    continue;
  }
  candidate = { ...c, file };
  console.log("picked", title, file.buf.length);
  break;
}

if (!candidate) throw new Error("No suitable biryani/pilau Commons image");

const path = `recipe-images/backfill/${recipe.slug}-auth-v1.${candidate.file.ext}`;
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
    credit: [candidate.artist, candidate.license, candidate.title].filter(Boolean).join(" · "),
    license_source: candidate.fullUrl || candidate.url,
  }),
});

// Patch prerender shell + sitemap if present
const og = `${url}/storage/v1/render/image/public/recipe-uploads/${path}?width=1200&height=1200&resize=cover&quality=75`;
const ogEsc = og.replace(/&/g, "&amp;");
const htmlPath = resolve(`public/recipe/${recipe.slug}/index.html`);
if (existsSync(htmlPath)) {
  let html = readFileSync(htmlPath, "utf8");
  html = html.replace(/(<meta property="og:image" content=")[^"]+(")/, `$1${ogEsc}$2`);
  html = html.replace(/(<meta name="twitter:image" content=")[^"]+(")/, `$1${ogEsc}$2`);
  html = html.replace(
    /https:\/\/qfctezxqcomhrasrsvjg\.supabase\.co\/storage\/v1\/(?:object|render\/image)\/public\/recipe-uploads\/[^"'\s]+/g,
    (m) => {
      if (m.includes("unsplash") || m.includes("biryani-yapwani") || m.includes("photo-")) {
        if (m.includes("render/image")) {
          const wh = m.match(/width=(\d+)(?:&amp;|&)height=(\d+)/);
          if (wh) {
            return `${url}/storage/v1/render/image/public/recipe-uploads/${path}?width=${wh[1]}&height=${wh[2]}&resize=cover&quality=75`.replace(
              /&/g,
              m.includes("&amp;") ? "&amp;" : "&"
            );
          }
          return ogEsc;
        }
        return publicUrl;
      }
      return m;
    }
  );
  writeFileSync(htmlPath, html);
  console.log("patched html shell");
}

const sitemapPath = resolve("public/sitemap-recipes.xml");
if (existsSync(sitemapPath)) {
  let sitemap = readFileSync(sitemapPath, "utf8");
  const loc = "https://www.ladhaquest.com/recipe/biryani-yapwani-tanzania";
  const re = new RegExp(
    `(<loc>${loc.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}</loc>[\\s\\S]*?<image:loc>)[^<]+(</image:loc>)`
  );
  if (re.test(sitemap)) {
    sitemap = sitemap.replace(re, `$1${publicUrl}$2`);
    writeFileSync(sitemapPath, sitemap);
    console.log("patched sitemap");
  }
}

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
