/**
 * Fix recipes that inherited spirit/drink donor images (grogue/fura).
 * node scripts/_fix-drink-donor-mismatches.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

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
const UA = "LadhaQuestDonorMismatchFix/1.0";
const BUCKET = "recipe-uploads";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FIXES = [
  {
    slug: "djagacida-cape-verde",
    why: "Inherited grogue (sugarcane spirit) donor — need Cape Verde rice & beans / chicken-rice.",
    candidates: [
      "File:Arroz de feijão.jpg",
      "File:Rice and beans.jpg",
      "File:Feijoada.jpg",
      "File:Arroz com feijão.jpg",
      "File:Chicken and rice.jpg",
      "File:Jollof rice.jpg",
    ],
    search: ["Cape Verde rice beans", "arroz feijão", "jagacida", "rice and beans Africa"],
    accept: /(rice|arroz|bean|feij|chicken|jollof)/i,
    reject: /grogue|rum|spirit|bottle|portrait|map|logo/i,
  },
  {
    slug: "dundu-da-yaji-niger",
    why: "Inherited fura (millet drink) donor — need fried yam sticks with yaji spice.",
    candidates: [
      "File:Fried yam.jpg",
      "File:Dundu.jpg",
      "File:Yam chips.jpg",
      "File:Fried yam Nigeria.jpg",
      "File:Suya.jpg",
      "File:Fried plantain.jpg",
    ],
    search: ["fried yam Nigeria", "dundu yam", "yam chips Africa", "yaji spice meat"],
    accept: /(yam|dundu|fried|suya|chip)/i,
    reject: /fura|milk|porridge|drink|portrait|map|logo/i,
  },
  {
    slug: "hura-da-gurasa-niger",
    why: "Inherited fura donor — need sour millet porridge with gurasa flatbread.",
    candidates: [
      "File:Gurasa.jpg",
      "File:Fura da nono.jpg",
      "File:Millet porridge.jpg",
      "File:Tuwo masara.jpg",
      "File:Kunu.jpg",
      "File:Hausa bread.jpg",
    ],
    search: ["gurasa bread Niger", "fura da nono", "millet porridge Hausa", "tuwo"],
    accept: /(gurasa|fura|millet|porridge|tuwo|bread|kunu)/i,
    reject: /grogue|spirit|bottle|portrait|map|logo|yam fry/i,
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

async function commonsSearch(query) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrlimit: "12",
      gsrnamespace: "6",
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "1600",
    });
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
        description: strip(meta.ImageDescription?.value || "").slice(0, 280),
      };
    })
    .filter(Boolean);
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

function ok(c, fix) {
  const blob = `${c.title} ${c.description}`;
  if (fix.reject.test(blob)) return false;
  return fix.accept.test(blob) || fix.accept.test(c.title);
}

const report = [];
for (const fix of FIXES) {
  console.log(`\n=== ${fix.slug} ===`);
  const recipeRes = await fetch(
    `${url}/rest/v1/recipes?slug=eq.${fix.slug}&select=id,slug,name,image_url&limit=1`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  );
  const [recipe] = await recipeRes.json();
  if (!recipe) {
    report.push({ slug: fix.slug, status: "missing" });
    continue;
  }

  let candidate = null;
  for (const title of fix.candidates) {
    const c = await resolveFile(title);
    await sleep(400);
    if (c.missing) {
      console.log(" miss", title);
      continue;
    }
    if (!ok(c, fix) && !fix.accept.test(c.title)) {
      console.log(" reject", title);
      continue;
    }
    let file = await download(c.url);
    if (!file && c.fullUrl) file = await download(c.fullUrl);
    if (!file) continue;
    candidate = { ...c, file };
    break;
  }
  if (!candidate) {
    for (const q of fix.search) {
      const hits = await commonsSearch(q);
      await sleep(600);
      for (const h of hits) {
        if (!ok(h, fix)) continue;
        const file = await download(h.url);
        if (!file) continue;
        candidate = { ...h, file };
        break;
      }
      if (candidate) break;
    }
  }
  if (!candidate) {
    report.push({ slug: fix.slug, status: "no-candidate" });
    console.log(" no candidate");
    continue;
  }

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
  if (!put.ok) throw new Error(`upload ${put.status}`);
  const publicUrl = `${url}/storage/v1/object/public/${BUCKET}/${path}`;
  await fetch(`${url}/rest/v1/recipes?id=eq.${recipe.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: publicUrl }),
  });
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
  console.log(" ok", candidate.title);
  report.push({ slug: fix.slug, status: "fixed", now: publicUrl, source: candidate.title });
}

mkdirSync("output", { recursive: true });
writeFileSync(
  "output/drink-donor-mismatch-fix.json",
  JSON.stringify({ at: new Date().toISOString(), report }, null, 2)
);
console.log(JSON.stringify(report, null, 2));
