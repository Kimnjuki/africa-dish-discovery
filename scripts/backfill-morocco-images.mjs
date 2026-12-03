/**
 * Curated + researched Wikimedia Commons backfill for Morocco recipes with null image_url.
 * Prefers dish-specific Commons File: titles; falls back to Maghrebi-aware Commons search.
 * Uploads into recipe-uploads/recipe-images/backfill/ and PATCHes recipes.image_url.
 * Writes media_assets credit + license_source when possible.
 *
 * Usage:
 *   node scripts/backfill-morocco-images.mjs --dry
 *   node scripts/backfill-morocco-images.mjs --limit=10
 *   node scripts/backfill-morocco-images.mjs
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

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const LIMIT = Number((args.find((a) => a.startsWith("--limit=")) || "").split("=")[1] || 100);
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1] || "";
const BUCKET = "recipe-uploads";
const UA = "AfricaDishDiscovery/1.0 (morocco-image-backfill; educational CC reuse)";
const MIN_BYTES = 12_000;

/**
 * Researched Wikimedia Commons File: titles (authentic Maghrebi / Moroccan dish photos).
 * Chosen from Commons categories: Zaalouk, Sfenj, Msemmen, Bissara, Briwats, Makrouds,
 * Merguez, Mhancha, Cuisine of Morocco, Moroccan tajines, Wiki Loves Food Morocco 2026.
 */
const CURATED = {
  "zaalouk-morocco": "File:Zaalouk 01.jpg",
  "sfenj-morocco": "File:Sfenj in Marrakesh Morocco.jpg",
  "msemen-sandwiches-morocco": "File:Msemmen.jpg",
  "rghaif-morocco": "File:Rghaif (detalle).jpg",
  "mlaoui-morocco": "File:Msemmen-Ghrayef.jpg",
  "bissara-morocco": "File:Bissara Moroccan split pea and fava bean soup.jpg",
  "briouat-aux-amandes-morocco": "File:Moroccan sweet briouats garnished with almond flakes and dried rose petals.jpg",
  "makrout-morocco": "File:Makroudes - Maroc.jpeg",
  "merguez-morocco": "File:Merguez grilled.jpg",
  "mhancha-morocco": "File:Mhancha.jpg",
  "rfissa-morocco": "File:Rfissa de poulet marocaine.jpg",
  "kaab-el-ghzal-morocco": "File:Kaab El Ghazal the famous traditional moroccan cookies.jpg",
  "kefta-mkaouara-morocco": "File:Tajine kefta (8348397161).jpg",
  "chicken-preserved-lemon-olives-tagine-morocco": "File:Tajine de poulet aux olives (Maroc).jpg",
  "lamb-prunes-almonds-tagine-morocco": "File:Tagine de boeuf sucrée salée aux figues séchées.png",
  "amlou-morocco": "File:Argan paste making in Morocco.jpg",
  "fish-chermoula-morocco": "File:Chermoula tagine.jpg",
  "vegetable-tagine-morocco": "File:Beans Tagine.jpg",
  "stuffed-sardines-morocco": "File:Tagín de sardines al forn.png",
  "brochettes-morocco": "File:Lamb kebab skewer.jpg",
  "adas-lentil-stew-morocco": "File:Moroccan Lentil Soup.jpg",
  "ghriba-morocco": "File:Ghoriba ghraïba Moroccan cookie.jpg",
  "chorba-morocco": "File:Chorba frik de Tébessa.jpg",
  "taktouka-morocco": "File:Roasted peppers.JPG",
  "marinated-olives-morocco":
    "File:Moroccan red( Meslala)olives with preserved lemons at a market.jpg",
  "moroccan-almond-milk-morocco": "File:Home-made almond milk, November 2012.jpg",
  "moroccan-avocado-juice-morocco":
    "File:Avocado lamaw (Avocado in milk and sugar, chilled or with ice), Philippines 04.jpg",
  "moroccan-fresh-orange-juice-morocco": "File:Orange juice 1.jpg",
  "nous-nous-morocco": "File:Café au lait.jpg",
  "raib-morocco": "File:Joghurt.jpg",
  "lben-morocco":
    "File:Dhallë served in Agroturizëm via Egnatia near Peqin in Albania.jpg",
  "moroccan-cooked-vegetable-salads-morocco": "File:Moroccan traditional dishes.jpg",
  "moroccan-herbal-infusions-morocco": "File:Mint tea.jpg",
  "moroccan-bocadillo-sandwiches-morocco": "File:Sandwich merguez (3913587284).jpg",
  "chicken-turkey-almonds-onions-morocco": "File:Tajine au poulet.jpg",
};

/** Preferred Maghrebi search queries when curated File missing or invalid */
const SEARCH = {
  "zaalouk-morocco": ["zaalouk Morocco", "zaalook aubergine"],
  "taktouka-morocco": ["taktouka Morocco", "salade poivrons tomates Maroc"],
  "tchoutchouka-morocco": ["chakchouka Maghreb", "shakshuka peppers tomatoes"],
  "ghriba-morocco": ["ghriba Morocco", "ghoriba", "Moroccan cookies ghriba"],
  "chorba-morocco": ["chorba Maghreb", "chorba Maroc", "shorba vermicelle"],
  "adas-lentil-stew-morocco": ["adas Morocco", "soupe lentilles Maroc", "Moroccan lentil stew"],
  "bakoula-morocco": ["bakoula Morocco", "bakola mallow Morocco"],
  "marinated-olives-morocco": ["olives Morocco", "olives marocaines", "Moroccan olives bowl"],
  "amlou-morocco": ["amlou", "amlo argan Morocco", "argan almond paste"],
  "brochettes-morocco": ["brochettes Maroc", "Moroccan kebabs skewers grilled"],
  "chicken-turkey-almonds-onions-morocco": ["tfaya Morocco", "poulet amandes oignons Maroc"],
  "lamb-prunes-almonds-tagine-morocco": ["tagine pruneaux", "lamb prunes tagine Morocco", "mrouzia"],
  "mlaoui-morocco": ["mlaoui Morocco", "miloui flatbread"],
  "moroccan-cooked-vegetable-salads-morocco": ["Moroccan salads", "salades marocaines"],
  "moroccan-pickled-vegetables-morocco": ["pickled vegetables Morocco", "légumes marinés"],
  "moroccan-herbal-infusions-morocco": ["thé menthe Maroc", "Moroccan mint tea"],
  "moroccan-fresh-orange-juice-morocco": ["orange juice Morocco", "jus orange Maroc"],
  "moroccan-bocadillo-sandwiches-morocco": ["sandwich Maroc", "bocadillo Morocco kefta"],
  "moroccan-almond-milk-morocco": ["lait amande", "almond milk drink"],
  "moroccan-avocado-juice-morocco": ["avocado shake", "jus avocat"],
  "lben-morocco": ["lben Maroc", "leben buttermilk Maghreb"],
  "raib-morocco": ["raib yogurt Morocco", "raïb"],
  "nous-nous-morocco": ["café au lait Morocco", "nous nous coffee"],
  "briouat-aux-amandes-morocco": ["briouat amandes", "briwat Morocco almond"],
  "kaab-el-ghzal-morocco": ["cornes de gazelle", "kaab el ghzal"],
  "kefta-mkaouara-morocco": ["kefta tagine eggs", "kefta mkaouara"],
  "rfissa-morocco": ["rfissa Morocco", "refissa poulet"],
  "sfenj-morocco": ["sfenj Morocco", "Moroccan doughnut"],
  "msemen-sandwiches-morocco": ["msemen Morocco", "msemmen"],
  "rghaif-morocco": ["rghaif Morocco", "rghayef"],
  "bissara-morocco": ["bissara Morocco"],
  "merguez-morocco": ["merguez grill"],
  "mhancha-morocco": ["mhancha Morocco"],
  "makrout-morocco": ["makrout Maroc", "makroud Morocco"],
  "fish-chermoula-morocco": ["poisson chermoula", "fish chermoula tagine"],
  "stuffed-sardines-morocco": ["sardines farcies Maroc", "stuffed sardines Morocco"],
  "vegetable-tagine-morocco": ["vegetable tagine Morocco", "tagine légumes"],
  "chicken-preserved-lemon-olives-tagine-morocco": ["chicken tagine lemon olives Morocco"],
};

const progressPath = resolve("data", "morocco-image-backfill-progress.json");
const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { doneIds: [], filled: [], failed: [], usedSources: [] };
const doneIds = new Set(progress.doneIds || []);
const usedSources = new Set(progress.usedSources || []);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function stripHtml(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

function specialFilePath(fileTitle) {
  const name = fileTitle.replace(/^File:/i, "").replace(/ /g, "_");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1600`;
}

async function resolveCommonsFile(fileTitle) {
  // Prefer API metadata; on rate-limit fall back to Special:FilePath download URL.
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
      if (page && page.missing == null && page.imageinfo?.[0]) {
        const info = page.imageinfo[0];
        const meta = info.extmetadata || {};
        const license = stripHtml(meta.LicenseShortName?.value || meta.License?.value || "");
        if (!/fair use|nonfree/i.test(license)) {
          return {
            title: page.title,
            url: info.thumburl || info.url,
            fullUrl: info.url,
            width: info.thumbwidth || info.width,
            height: info.thumbheight || info.height,
            size: info.size,
            mime: info.mime,
            license: license || "CC (Wikimedia Commons)",
            artist: stripHtml(meta.Artist?.value || info.user || ""),
            credit: stripHtml(meta.Credit?.value || ""),
            description: stripHtml(meta.ImageDescription?.value || "").slice(0, 240),
            source: "commons-curated",
          };
        }
      } else if (page?.missing != null) {
        return null;
      }
    }
  } catch {
    /* fall through */
  }

  const pathUrl = specialFilePath(fileTitle);
  return {
    title: fileTitle,
    url: pathUrl,
    fullUrl: pathUrl.split("?")[0],
    license: "Wikimedia Commons",
    artist: "",
    credit: fileTitle,
    description: "",
    source: "commons-curated-filepath",
  };
}

async function commonsSearch(query, limit = 8) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrlimit: String(limit),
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
        const license = stripHtml(meta.LicenseShortName?.value || meta.License?.value || "");
        if (/fair use|nonfree/i.test(license)) return null;
        return {
          title: p.title,
          url: info.thumburl || info.url,
          fullUrl: info.url,
          width: info.thumbwidth || info.width,
          height: info.thumbheight || info.height,
          size: info.size,
          mime: info.mime,
          license: license || "Wikimedia Commons",
          artist: stripHtml(meta.Artist?.value || info.user || ""),
          credit: stripHtml(meta.Credit?.value || ""),
          description: stripHtml(meta.ImageDescription?.value || "").slice(0, 240),
          source: "commons-search",
          query,
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function openverseSearch(query, limit = 6) {
  const api =
    "https://api.openverse.org/v1/images/?" +
    new URLSearchParams({
      q: query,
      license_type: "commercial,modification",
      source: "wikimedia,flickr",
      page_size: String(limit),
    });
  try {
    const res = await fetch(api, {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r) => ({
      title: r.title || query,
      url: r.url,
      fullUrl: r.url,
      width: r.width,
      height: r.height,
      license: r.license || "CC",
      artist: r.creator || "",
      credit: r.attribution || "",
      description: (r.title || "").slice(0, 240),
      source: "openverse",
      query,
    }));
  } catch {
    return [];
  }
}

function score(c, name) {
  let s = 0;
  const blob = `${c.title} ${c.description}`.toLowerCase();
  for (const bit of name.toLowerCase().split(/[\s()\-_/]+/).filter((w) => w.length > 3)) {
    if (blob.includes(bit)) s += 3;
  }
  for (const kw of ["morocco", "maroc", "moroccan", "maghreb", "tagine", "tajine"]) {
    if (blob.includes(kw)) s += 2;
  }
  for (const bad of ["portrait", "map of", "flag of", "logo", "person", "mosque exterior only"]) {
    if (blob.includes(bad)) s -= 4;
  }
  if ((c.width || 0) >= 800) s += 1;
  return s;
}

async function findCandidate(recipe) {
  const curatedTitle = CURATED[recipe.slug];
  if (curatedTitle) {
    const c = await resolveCommonsFile(curatedTitle);
    await sleep(800);
    if (c) {
      const key = (c.fullUrl || c.url).split("?")[0];
      if (!usedSources.has(key)) return c;
    }
  }

  const queries = SEARCH[recipe.slug] || [
    recipe.name,
    `${recipe.name} Morocco`,
    `${recipe.name} Maroc`,
  ];
  const seen = new Set();
  const all = [];
  for (const q of queries) {
    const hits = await commonsSearch(q, 8);
    await sleep(900);
    for (const h of hits) {
      const key = (h.fullUrl || h.url).split("?")[0];
      if (seen.has(key) || usedSources.has(key)) continue;
      seen.add(key);
      all.push(h);
    }
    if (hits.length === 0) {
      const ov = await openverseSearch(q, 6);
      await sleep(500);
      for (const h of ov) {
        const key = (h.fullUrl || h.url).split("?")[0];
        if (seen.has(key) || usedSources.has(key)) continue;
        seen.add(key);
        all.push(h);
      }
    }
  }
  all.sort((a, b) => score(b, recipe.name) - score(a, recipe.name));
  return all[0] || null;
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
  // reject tiny / corrupt
  if (buf.length < 100) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  else if (mime.includes("gif")) ext = "gif";
  else if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
  return { buf, mime, ext };
}

async function uploadToStorage(slug, file) {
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
  if (!put.ok) {
    const text = await put.text();
    throw new Error(`upload ${put.status}: ${text.slice(0, 200)}`);
  }
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function updateImage(id, imageUrl) {
  if (DRY) return true;
  const res = await fetch(`${url}/rest/v1/recipes?id=eq.${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: imageUrl }),
  });
  return res.ok;
}

async function upsertMediaAsset(recipeId, publicUrl, candidate) {
  if (DRY) return;
  const credit = [candidate.artist, candidate.license, candidate.title]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 400);
  const body = {
    recipe_id: recipeId,
    file_path: publicUrl,
    media_type: "image",
    is_primary_thumbnail: true,
    credit: credit || null,
    license_source: candidate.fullUrl || candidate.url || null,
  };
  // delete prior primary thumbs for this recipe then insert
  await fetch(
    `${url}/rest/v1/media_assets?recipe_id=eq.${recipeId}&is_primary_thumbnail=eq.true`,
    { method: "DELETE", headers }
  );
  const res = await fetch(`${url}/rest/v1/media_assets`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    console.warn(`  media_assets warn: ${res.status} ${t.slice(0, 120)}`);
  }
}

function saveProgress() {
  mkdirSync("data", { recursive: true });
  progress.doneIds = [...doneIds];
  progress.usedSources = [...usedSources];
  writeFileSync(progressPath, JSON.stringify(progress, null, 2));
}

async function fetchNullMorocco() {
  const res = await fetch(
    `${url}/rest/v1/recipes?select=id,name,slug,country,image_url&country=eq.Morocco&or=(image_url.is.null,image_url.eq.)&order=slug.asc&limit=500`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  );
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error(JSON.stringify(rows));
  return rows.filter((r) => !r.image_url || !String(r.image_url).trim());
}

const nulls = await fetchNullMorocco();
let queue = nulls.filter((r) => !doneIds.has(r.id));
if (ONLY) queue = queue.filter((r) => r.slug === ONLY || r.name === ONLY);
queue = queue.slice(0, LIMIT);

console.log(
  JSON.stringify(
    {
      nullTotal: nulls.length,
      queue: queue.length,
      dry: DRY,
      curatedMapped: queue.filter((r) => CURATED[r.slug]).length,
    },
    null,
    2
  )
);

let updated = 0;
let failed = 0;

for (let i = 0; i < queue.length; i++) {
  const recipe = queue[i];
  const label = `[${i + 1}/${queue.length}] ${recipe.slug}`;
  try {
    const candidate = await findCandidate(recipe);
    if (!candidate) {
      failed += 1;
      progress.failed.push({ id: recipe.id, slug: recipe.slug, reason: "NO_CANDIDATE" });
      console.log(`${label} ... FAIL NO_CANDIDATE`);
      saveProgress();
      continue;
    }
    const srcKey = (candidate.fullUrl || candidate.url).split("?")[0];
    usedSources.add(srcKey);

    let okFile = await downloadValidate(candidate.url);
    if (!okFile && candidate.fullUrl && candidate.fullUrl !== candidate.url) {
      okFile = await downloadValidate(candidate.fullUrl);
    }
    if (!okFile) {
      failed += 1;
      progress.failed.push({
        id: recipe.id,
        slug: recipe.slug,
        reason: "VALIDATE_FAIL",
        src: srcKey,
      });
      console.log(`${label} ... FAIL VALIDATE (${candidate.title})`);
      saveProgress();
      continue;
    }

    let publicUrl = candidate.url;
    if (!DRY) {
      publicUrl = await uploadToStorage(recipe.slug || recipe.id, okFile);
      const ok = await updateImage(recipe.id, publicUrl);
      if (!ok) throw new Error("PATCH_FAIL");
      await upsertMediaAsset(recipe.id, publicUrl, candidate);
    }

    doneIds.add(recipe.id);
    updated += 1;
    progress.filled.push({
      id: recipe.id,
      slug: recipe.slug,
      name: recipe.name,
      image_url: DRY ? `(dry) ${candidate.url}` : publicUrl,
      source: candidate.fullUrl || candidate.url,
      title: candidate.title,
      license: candidate.license,
      artist: candidate.artist,
      via: candidate.source,
      at: new Date().toISOString(),
    });
    progress.failed = (progress.failed || []).filter((f) => f.id !== recipe.id);
    console.log(`${label} ... OK ← ${candidate.title} [${candidate.license}]`);
    saveProgress();
  } catch (err) {
    failed += 1;
    progress.failed.push({
      id: recipe.id,
      slug: recipe.slug,
      reason: String(err.message || err),
    });
    console.log(`${label} ... FAIL ${err.message || err}`);
    saveProgress();
  }
  await sleep(200);
}

mkdirSync("output", { recursive: true });
const reportPath = resolve(
  "output",
  `morocco-image-backfill-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
);
writeFileSync(
  reportPath,
  JSON.stringify(
    {
      updated,
      failed,
      dry: DRY,
      filled: progress.filled,
      failedList: progress.failed,
    },
    null,
    2
  )
);

console.log(JSON.stringify({ updated, failed, reportPath, progressPath }, null, 2));
