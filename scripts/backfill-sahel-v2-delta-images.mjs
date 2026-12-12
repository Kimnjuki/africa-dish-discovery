/**
 * Curated Commons backfill for Sahel/Central v2 delta (7 Burkina items).
 *   node scripts/backfill-sahel-v2-delta-images.mjs --dry
 *   node scripts/backfill-sahel-v2-delta-images.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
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

const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const key = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").replace(
  /^["']|["']$/g,
  ""
);
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SECRET_KEY");
  process.exit(1);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

const DRY = process.argv.includes("--dry");
const BUCKET = "recipe-uploads";
const UA = "LadhaQuestSahelV2DeltaImages/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const MIN_BYTES = 10_000;
const progressPath = resolve("data/sahel-v2-delta-image-progress.json");

const CURATED = {
  "ben-saalga-burkina-faso": {
    file: "File:Lakh - arraw millet porridge 3. fermented milk topping.jpg",
    confidence: "medium",
    note: "Fermented millet porridge with topping (ben-saalga family analogue; no Commons File:Ben-saalga).",
  },
  "banfora-burkina-faso": {
    file: "File:Welsh cakes.jpg",
    confidence: "medium",
    note: "Banfora is pan-fried pineapple shortcakes often compared to Welsh cakes; no labeled Banfora Commons photo.",
  },
  "wesla-burkina-faso": {
    file: "File:Couscous de mil.jpg",
    confidence: "medium",
    note: "Millet couscous (ouesla/wesla staple type).",
  },
  "spaghetti-au-soumbala-burkina-faso": {
    file: "File:Soumbala burkinabè.jpg",
    confidence: "medium",
    note: "Authentic Burkinabè soumbala (key flavouring); pasta-plate Commons hits are generic.",
  },
  "tedo-burkina-faso": {
    file: "File:Baobab juice - color.jpg",
    confidence: "high",
    note: "Baobab/pain-de-singe juice (tédo/toédo).",
  },
  "yamaccu-burkina-faso": {
    file: "File:Ginger Juice, with other Herbs. Traditional Congolese Juice to treat Cold Cough and Sore Throat.jpg",
    confidence: "medium",
    note: "Central/West African fresh ginger juice analogue (yamaccu).",
  },
  "jus-de-weda-burkina-faso": {
    file: "File:Saba senegalensis - ripe fruit pulp.jpg",
    confidence: "high",
    note: "Ripe Saba senegalensis (weda/madd) pulp used for jus de weda.",
  },
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolveCommonsFile(title) {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata|size|mime&format=json&titles=" +
    encodeURIComponent(title);
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  const data = await res.json();
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || page.missing != null || !page.imageinfo?.[0]) return null;
  const ii = page.imageinfo[0];
  const meta = ii.extmetadata || {};
  return {
    title: page.title,
    url: ii.url,
    fullUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    mime: ii.mime,
    artist: (meta.Artist?.value || "").replace(/<[^>]+>/g, "").slice(0, 200),
    license: meta.LicenseShortName?.value || meta.License?.value || "",
  };
}

async function downloadValidate(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < MIN_BYTES) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  return { buf, mime, ext };
}

async function uploadToStorage(slug, file) {
  const path = `recipe-images/sahel-gap/${slug}.${file.ext}`;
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
  if (!put.ok) throw new Error(`upload ${put.status}: ${(await put.text()).slice(0, 200)}`);
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { filled: [], failed: [], skipped: [] };

const slugs = Object.keys(CURATED);
const or = slugs.map((s) => `slug.eq.${encodeURIComponent(s)}`).join(",");
const liveRes = await fetch(
  `${url}/rest/v1/recipes?select=id,slug,name,country,image_url&or=(${or})`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const liveRows = await liveRes.json();
if (!Array.isArray(liveRows)) throw new Error(JSON.stringify(liveRows));
const liveBySlug = new Map(liveRows.map((r) => [r.slug, r]));

console.log(`Mode: ${DRY ? "DRY" : "LIVE"} · targets=${slugs.length} · live=${liveRows.length}`);

for (const slug of slugs) {
  const live = liveBySlug.get(slug);
  const curated = CURATED[slug];
  if (!live) {
    progress.skipped.push({ slug, reason: "not-in-db" });
    console.log(`SKIP missing ${slug}`);
    continue;
  }
  if (live.image_url) {
    console.log(`skip has-image ${slug}`);
    continue;
  }

  console.log(`\n→ ${slug}`);
  let candidate = await resolveCommonsFile(curated.file);
  await sleep(800);
  if (!candidate) {
    // fallbacks for brittle titles
    const alts = {
      "banfora-burkina-faso": [
        "File:Welshcakes.jpg",
        "File:Welsh cakes on a plate.jpg",
        "File:Homemade welsh cakes.jpg",
      ],
      "wesla-burkina-faso": [
        "File:Couscous mil.jpg",
        "File:Thiere.jpg",
        "File:Couscous Senegalese thièré with chicken and sauce.jpg",
      ],
      "spaghetti-au-soumbala-burkina-faso": [
        "File:Soumbala burkinabè.jpg",
        "File:Sumbala balls and the African locust bean seeds they are prepared from (Kera (Dédougou District), Burkina Faso, June 2014).jpg",
        "File:Parkia biglobosa Soumbala.JPG",
      ],
    };
    for (const alt of alts[slug] || []) {
      candidate = await resolveCommonsFile(alt);
      await sleep(800);
      if (candidate) {
        curated.file = alt;
        curated.note += ` Fallback file: ${alt}.`;
        break;
      }
    }
  }
  if (!candidate) {
    console.log("  FAIL resolve", curated.file);
    progress.failed.push({ slug, reason: "resolve", file: curated.file });
    writeFileSync(progressPath, JSON.stringify(progress, null, 2));
    continue;
  }

  candidate.confidence = curated.confidence;
  candidate.note = curated.note;
  console.log(`  ${candidate.title} [${curated.confidence}]`);

  const file = await downloadValidate(candidate.url);
  await sleep(400);
  if (!file) {
    console.log("  FAIL download");
    progress.failed.push({ slug, reason: "download", title: candidate.title });
    writeFileSync(progressPath, JSON.stringify(progress, null, 2));
    continue;
  }

  let publicUrl;
  try {
    publicUrl = DRY ? `(dry) ${candidate.url}` : await uploadToStorage(slug, file);
  } catch (e) {
    console.log("  FAIL upload", e.message);
    progress.failed.push({ slug, reason: "upload", error: String(e.message) });
    writeFileSync(progressPath, JSON.stringify(progress, null, 2));
    continue;
  }

  if (!DRY) {
    const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${live.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ image_url: publicUrl }),
    });
    if (!patch.ok) {
      console.log("  FAIL patch");
      progress.failed.push({ slug, reason: "patch" });
      writeFileSync(progressPath, JSON.stringify(progress, null, 2));
      continue;
    }
    const credit = [candidate.artist, candidate.license, candidate.title]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 400);
    await fetch(
      `${url}/rest/v1/media_assets?recipe_id=eq.${live.id}&is_primary_thumbnail=eq.true`,
      { method: "DELETE", headers }
    );
    await fetch(`${url}/rest/v1/media_assets`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        recipe_id: live.id,
        file_path: publicUrl,
        media_type: "image",
        is_primary_thumbnail: true,
        credit: credit || null,
        license_source: candidate.fullUrl || null,
      }),
    });
  }

  progress.filled.push({
    slug,
    id: live.id,
    title: candidate.title,
    confidence: curated.confidence,
    note: curated.note,
    publicUrl: DRY ? null : publicUrl,
  });
  console.log(`  OK ${DRY ? "(dry)" : publicUrl}`);
  writeFileSync(progressPath, JSON.stringify(progress, null, 2));
  await sleep(600);
}

mkdirSync(resolve("data"), { recursive: true });
writeFileSync(progressPath, JSON.stringify(progress, null, 2));
console.log(`\nDone filled=${progress.filled.length} failed=${progress.failed.length}`);
