/**
 * Replace broken recipe image_url values (404 Unsplash etc.) with authentic
 * dish photos from Wikimedia Commons / Wikipedia / Openverse, upload to
 * Supabase storage, and PATCH recipes.image_url.
 *
 * node scripts/fix-broken-recipe-images.mjs
 * node scripts/fix-broken-recipe-images.mjs --limit=50
 * node scripts/fix-broken-recipe-images.mjs --dry-run
 * node scripts/fix-broken-recipe-images.mjs --concurrency=3
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const CONCURRENCY = Math.max(1, Number(args.concurrency || 3));
const DRY = Boolean(args["dry-run"]);
const ONLY_SLUG = args.slug ? String(args.slug) : null;
const MIN_BYTES = Number(args["min-bytes"] || 25 * 1024);
const INCLUDE_WIKI_429 = Boolean(args["include-wiki-429"]);

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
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

const BUCKET = "recipe-uploads";
const UA = "LadhaQuestBrokenImageFix/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const progressPath = resolve("data/broken-image-fix-progress.json");
const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { doneIds: [], failed: [], filled: [], usedUrls: [] };

const doneIds = new Set(progress.doneIds || []);
const usedUrls = new Set(progress.usedUrls || []);
const filled = Array.isArray(progress.filled) ? progress.filled : [];
const queryCache = new Map();

const BAD_TITLE_RE =
  /cover|logo|ornament|glyph|icon|diagram|map|chart|svg|book\b|cookbook|title page|frontispiece|decoration|clipart|clip art|symbol|badge|seal|flag|portrait of|signature|handwriting|text only|wordmark|qr code|sculpture|statue|spogliarello|painting of|fresco|mosaic|coin\b|medal|stamp|poster|album|after_/i;

/** Extra search phrases when dish name alone yields nothing useful */
const DISH_SYNONYMS = {
  "feijoada de bijagós": ["feijoada", "feijoada guinea-bissau", "african bean stew", "feijoada portuguesa"],
  "molho de palmares": ["palm sauce", "molho de dendê", "palm oil sauce africa", "sauce graine"],
  "okra soup sierra leone": ["okra soup", "okra stew west africa", "plasas okra", "african okra soup"],
  "riz au poisson comorien": ["comorian rice", "riz comorien", "comoros fish rice", "wali wa samaki"],
  télibélé: ["telibele", "groundnut stew guinea-bissau", "peanut stew west africa", "mafé"],
  "thieboudienne au mouton": ["thieboudienne", "thiéboudienne", "ceebu jen", "senegalese rice fish"],
  "thieré mauritanien": ["thiere", "thiéry", "mauritanian couscous", "couscous mauritania"],
  "yassa de frango bissau": ["chicken yassa", "poulet yassa", "yassa chicken", "yassa senegal"],
  zerdya: ["zarda rice", "zarda dessert", "sweet rice mauritania", "mauritanian dessert"],
  "zrig bidhan": ["zrig", "mauritanian milk drink", "leben drink", "fermented milk africa"],
  aiche: ["aïche mauritania", "aich couscous", "mauritanian couscous", "couscous mauritanie"],
  "aish tanoor": ["aish baladi", "tannour bread", "libyan bread", "flatbread libya"],
  agatogo: ["agatogo rwanda", "rwandan plantain stew", "matoke stew", "green banana stew rwanda"],
};

function saveProgress() {
  mkdirSync("data", { recursive: true });
  writeFileSync(
    progressPath,
    JSON.stringify(
      {
        doneIds: [...doneIds],
        usedUrls: [...usedUrls].slice(-20000),
        failed: (progress.failed || []).slice(-1000),
        filled: filled.slice(-5000),
        updatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
}

function cleanDishName(name) {
  return String(name || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isBadCandidate(urlOrTitle) {
  const s = String(urlOrTitle || "");
  if (BAD_TITLE_RE.test(s)) return true;
  if (/Cover\.jpe?g/i.test(s)) return true;
  return false;
}

function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

function claimUnused(candidates, seed) {
  const unique = [];
  const seen = new Set();
  for (const c of candidates) {
    const u = typeof c === "string" ? c : c?.url;
    if (!u || typeof u !== "string" || !/^https?:/.test(u)) continue;
    if (isBadCandidate(u) || isBadCandidate(c?.title)) continue;
    const base = u.split("?")[0];
    if (seen.has(base) || usedUrls.has(base) || usedUrls.has(u)) continue;
    seen.add(base);
    unique.push({ url: u, title: c?.title || "", score: c?.score || 0 });
  }
  if (!unique.length) return null;
  unique.sort((a, b) => (b.score || 0) - (a.score || 0));
  // Prefer higher score; break ties with seed hash for variety
  const topScore = unique[0].score || 0;
  const top = unique.filter((c) => (c.score || 0) === topScore);
  let h = 0;
  const s = String(seed || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return top[h % top.length];
}

function scoreCandidate(title, dish, country) {
  const t = String(title || "").toLowerCase();
  const d = String(dish || "").toLowerCase();
  const c = String(country || "").toLowerCase();
  let score = 0;
  const words = d.split(/\s+/).filter((w) => w.length > 2);
  for (const w of words) if (t.includes(w)) score += 3;
  if (d && t.includes(d)) score += 8;
  if (c && t.includes(c)) score += 2;
  if (/\b(food|dish|cuisine|recipe|salad|soup|stew|plate|meal|bread|rice|sauce|drink|couscous)\b/i.test(t))
    score += 2;
  // Short one-word dish names often false-match people/places — demand food context
  if (words.length <= 1 && d.length <= 8) {
    if (!/\b(food|dish|cuisine|recipe|soup|stew|plate|meal|bread|rice|sauce|couscous|drink|kitchen)\b/i.test(t) && !t.includes(c)) {
      score -= 6;
    }
  }
  return score;
}

async function searchCommons(query, dish, country) {
  const keyCache = `cm:${query}`;
  if (queryCache.has(keyCache)) return queryCache.get(keyCache);
  const qs = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "24",
    gsrsearch: `${query} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata|size",
    iiurlwidth: "1280",
    origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
    headers: { "User-Agent": UA, "Api-User-Agent": UA },
  });
  let urls = [];
  if (res.ok) {
    const data = await res.json();
    const pages = (data?.query?.pages || []).sort((a, b) => (a.index || 0) - (b.index || 0));
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime || "";
      if (!mime.startsWith("image/") || mime.includes("svg")) continue;
      const license = String(info.extmetadata?.LicenseShortName?.value || "").toLowerCase();
      if (license.includes("fair use") || license.includes("nc-") || license.includes("noncommercial")) continue;
      const title = p.title || info.extmetadata?.ObjectName?.value || "";
      if (isBadCandidate(title)) continue;
      urls.push({
        url: info.thumburl || info.url,
        title,
        score: scoreCandidate(title, dish, country),
      });
    }
  } else if (res.status === 429) {
    await sleep(2500);
  }
  queryCache.set(keyCache, urls);
  return urls;
}

async function searchWikipediaThumb(title, dish, country) {
  const keyCache = `wp:${title}`;
  if (queryCache.has(keyCache)) return queryCache.get(keyCache);
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  let urls = [];
  if (res.ok) {
    const data = await res.json();
    const u = data?.originalimage?.source || data?.thumbnail?.source;
    const t = data?.title || title;
    if (u && !isBadCandidate(u) && !isBadCandidate(t)) {
      urls = [{ url: u, title: t, score: scoreCandidate(t, dish, country) + 4 }];
    }
  }
  queryCache.set(keyCache, urls);
  return urls;
}

async function searchOpenverse(query, dish, country) {
  const keyCache = `ov:${query}`;
  if (queryCache.has(keyCache)) return queryCache.get(keyCache);
  const qs = new URLSearchParams({
    q: query,
    page_size: "20",
    license_type: "commercial,modification",
  });
  const res = await fetch(`https://api.openverse.org/v1/images/?${qs}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  let urls = [];
  if (res.ok) {
    const data = await res.json();
    urls = (data.results || [])
      .map((r) => {
        const title = `${r.title || ""} ${r.foreign_landing_url || ""}`;
        return {
          url: r.url || r.thumbnail,
          title,
          score: scoreCandidate(title, dish, country),
        };
      })
      .filter((x) => x.url);
  } else if (res.status === 429) {
    await sleep(2000);
  }
  queryCache.set(keyCache, urls);
  return urls;
}

function searchQueries(name, country) {
  const dish = cleanDishName(name);
  const words = dish.split(/\s+/).filter(Boolean);
  const first = words[0] || dish;
  const c = String(country || "").trim();
  const q = [];
  q.push(dish);
  if (c) q.push(`${dish} ${c}`);
  q.push(`${dish} food`);
  q.push(`${dish} dish`);
  if (c) q.push(`${dish} ${c} food`);
  if (first && first !== dish) q.push(`${first} food ${c}`.trim());
  if (c) q.push(`${first} ${c}`);
  const synKey = dish.toLowerCase();
  const syns = DISH_SYNONYMS[synKey] || DISH_SYNONYMS[first.toLowerCase()] || [];
  for (const s of syns) {
    q.push(s);
    if (c) q.push(`${s} ${c}`);
  }
  return [...new Set(q.filter(Boolean))];
}

async function findImageCandidates(recipe) {
  const dish = cleanDishName(recipe.name);
  const queries = searchQueries(recipe.name, recipe.country);
  const attempts = [];
  for (const q of queries) {
    attempts.push(() => searchWikipediaThumb(q, dish, recipe.country));
    attempts.push(() => searchCommons(q, dish, recipe.country));
    attempts.push(() => searchOpenverse(`${q} food`, dish, recipe.country));
    attempts.push(() => searchCommons(`${q} cuisine`, dish, recipe.country));
  }
  // African food category fallbacks still prefer dish-name scoring
  if (recipe.country) {
    attempts.push(() => searchCommons(`${recipe.country} cuisine food`, dish, recipe.country));
  }

  for (const attempt of attempts) {
    try {
      const urls = await attempt();
      const picked = claimUnused(urls, recipe.id || recipe.slug);
      // Require at least weak dish relevance when possible
      if (picked && (picked.score >= 3 || urls.every((u) => (u.score || 0) < 3))) return picked;
      if (picked && picked.score >= 1) return picked;
    } catch {
      /* continue */
    }
    await sleep(80);
  }
  return null;
}

async function downloadValidate(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const ab = await res.arrayBuffer();
  const buf = Buffer.from(ab);
  if (buf.length < MIN_BYTES) return null;
  const kind = sniffImage(buf);
  if (!kind) return null;
  return { buf, ...kind, sourceUrl: imageUrl };
}

async function uploadToStorage(slug, file) {
  const safe = String(slug || "recipe")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  const path = `recipe-images/fixed/${safe}.${file.ext}`;
  const uploadUrl = `${url}/storage/v1/object/${BUCKET}/${path}`;
  const put = await fetch(uploadUrl, {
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

const auditPath = resolve("output/broken-recipe-images.json");
if (!existsSync(auditPath)) {
  console.error("Missing output/broken-recipe-images.json — run audit-broken-recipe-images.mjs first");
  process.exit(1);
}
const audit = JSON.parse(readFileSync(auditPath, "utf8"));

let targets = (audit.broken || []).filter((r) => {
  if (!r.image_url) return true;
  if (r.status === 404) return true;
  if (INCLUDE_WIKI_429 && r.status === 429 && /wikimedia|wikipedia/i.test(r.image_url)) return true;
  return false;
});

if (ONLY_SLUG) targets = targets.filter((r) => r.slug === ONLY_SLUG);

// Seed used urls from filled progress
for (const f of filled) {
  if (f.image_url) usedUrls.add(String(f.image_url).split("?")[0]);
  if (f.source) usedUrls.add(String(f.source).split("?")[0]);
}

const queue = targets.filter((r) => !doneIds.has(r.id)).slice(0, LIMIT);
console.log(
  JSON.stringify(
    {
      targets: targets.length,
      queue: queue.length,
      concurrency: CONCURRENCY,
      dry: DRY,
      onlySlug: ONLY_SLUG,
    },
    null,
    2
  )
);

let updated = 0;
let failed = 0;
let index = 0;

async function processOne(recipe, i) {
  const label = `[${i + 1}/${queue.length}] ${recipe.slug || recipe.name}`;
  let lastErr = null;

  for (let tryN = 0; tryN < 6; tryN++) {
    const candidate = await findImageCandidates(recipe);
    if (!candidate) {
      lastErr = "NO_IMAGE";
      break;
    }
    usedUrls.add(candidate.url.split("?")[0]);
    usedUrls.add(candidate.url);

    try {
      const file = await downloadValidate(candidate.url);
      if (!file) {
        lastErr = "VALIDATE_FAIL";
        continue;
      }
      let publicUrl = candidate.url;
      if (!DRY) {
        try {
          publicUrl = await uploadToStorage(recipe.slug || recipe.id, file);
        } catch (uploadErr) {
          // Fall back to licensed source URL if storage upload fails
          publicUrl = candidate.url;
          console.log(`${label} ... upload fallback (${uploadErr.message})`);
        }
      } else {
        publicUrl = `(dry) ${candidate.url}`;
      }
      const ok = await updateImage(recipe.id, DRY ? candidate.url : publicUrl);
      if (!ok) {
        lastErr = "PATCH_FAIL";
        continue;
      }
      doneIds.add(recipe.id);
      updated += 1;
      filled.push({
        id: recipe.id,
        slug: recipe.slug,
        name: recipe.name,
        country: recipe.country,
        image_url: DRY ? candidate.url : publicUrl,
        source: candidate.url,
        score: candidate.score,
        at: new Date().toISOString(),
      });
      progress.failed = (progress.failed || []).filter((f) => f.id !== recipe.id);
      console.log(`${label} ... OK score=${candidate.score || 0}`);
      saveProgress();
      return;
    } catch (err) {
      lastErr = String(err.message || err);
      await sleep(250);
    }
  }

  failed += 1;
  console.log(`${label} ... FAIL ${lastErr || "unknown"}`);
  progress.failed = progress.failed || [];
  progress.failed.push({
    id: recipe.id,
    slug: recipe.slug,
    name: recipe.name,
    reason: lastErr || "unknown",
  });
  saveProgress();
}

async function worker() {
  while (true) {
    const i = index++;
    if (i >= queue.length) return;
    await processOne(queue[i], i);
    await sleep(150);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
saveProgress();
console.log(JSON.stringify({ updated, failed, filledTotal: filled.length, doneIds: doneIds.size }, null, 2));
