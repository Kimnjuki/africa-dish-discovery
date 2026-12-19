/**
 * Replace reused Unsplash / fragile hotlinked recipe heroes with dish-specific
 * Wikimedia Commons photos. No generic family fallbacks.
 *
 *   node scripts/repair-image-relevance.mjs --dry-run --limit=20
 *   node scripts/repair-image-relevance.mjs --limit=80
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const DRY = Boolean(args["dry-run"]);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const CONCURRENCY = Math.max(1, Number(args.concurrency || 2));

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};
const BUCKET = "recipe-uploads";
const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN_BYTES = 20 * 1024;

const FRAGILE_HOSTS = new Set([
  "encrypted-tbn0.gstatic.com",
  "cdn.tasteatlas.com",
  "www.tasteatlas.com",
  "images.rawpixel.com",
  "i.pinimg.com",
  "blogger.googleusercontent.com",
  "www.diversityplus.com",
  "img.magnific.com",
  "thumbs.dreamstime.com",
]);

const THIN = new Set(["Gabon", "Republic of the Congo", "Tanzania", "Uganda"]);
const STOP = new Set(
  "with and the ya wa style recipe dish african authentic homemade traditional food".split(" ")
);
const GENERIC = new Set(
  "soup stew sauce rice bread cake drink juice salad porridge chicken fish meat bean beans vegetable vegetables fried grilled roasted cooked plate".split(
    " "
  )
);
const BAD_TITLE_RE =
  /cover|logo|ornament|glyph|icon|diagram|map|chart|svg|book\b|cookbook|title page|portrait|person|people|flag|coat of arms|stamp|coin|building|street view|market stall|restaurant interior|paysage|landscape|municipality|social networking|species of|city in|software|locator map|totem|temple|phoenix hall|byodoin|\bplant\b|chicken breed|hall uji/i;
const FOOD_HINT =
  /\b(food|dish|cuisine|recipe|salad|soup|stew|plate|meal|bread|rice|sauce|drink|chicken|fish|beef|lamb|bean|porridge|pancake|curry|grilled|fried|cooked|cake|dessert)\b/i;

const progressPath = resolve("data/image-relevance-repair-progress.json");
const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { doneIds: [], failed: [], filled: [], usedUrls: [] };
const doneIds = new Set(progress.doneIds || []);
const usedUrls = new Set(progress.usedUrls || []);
const filled = Array.isArray(progress.filled) ? progress.filled : [];
const failed = Array.isArray(progress.failed) ? progress.failed : [];
const queryCache = new Map();

function saveProgress() {
  mkdirSync("data", { recursive: true });
  writeFileSync(
    progressPath,
    JSON.stringify(
      {
        doneIds: [...doneIds],
        usedUrls: [...usedUrls].slice(-20000),
        failed: failed.slice(-800),
        filled: filled.slice(-2000),
        updatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
}

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

function hostOf(imageUrl) {
  try {
    return new URL(imageUrl).hostname;
  } catch {
    return "";
  }
}

function unsplashId(imageUrl) {
  const m = String(imageUrl || "").match(/photo-([0-9a-zA-Z_-]+)/);
  return m ? m[1] : null;
}

function baseUrl(imageUrl) {
  try {
    const u = new URL(imageUrl);
    return `${u.origin}${u.pathname}`;
  } catch {
    return String(imageUrl || "").split("?")[0];
  }
}

function tokens(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

function distinctiveTokens(name) {
  const all = tokens(name);
  const distinct = all.filter((w) => !GENERIC.has(w));
  return distinct.length ? distinct : all;
}

function cleanDishName(name) {
  return String(name || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreCandidate(title, dish, country) {
  const t = String(title || "").toLowerCase();
  if (BAD_TITLE_RE.test(t)) return -100;
  const dishTokens = distinctiveTokens(dish);
  const hits = dishTokens.filter((w) => t.includes(w));
  let score = hits.length * 5;
  if (cleanDishName(dish) && t.includes(cleanDishName(dish).toLowerCase())) score += 10;
  if (country && t.includes(String(country).toLowerCase())) score += 2;
  if (FOOD_HINT.test(t)) score += 2;
  if (!hits.length) score -= 6;
  return score;
}

function acceptCandidate(candidate, dish) {
  if (!candidate || candidate.score < 10) return false;
  const title = String(candidate.title || "").toLowerCase();
  if (BAD_TITLE_RE.test(title)) return false;
  const hits = distinctiveTokens(dish).filter((w) => title.includes(w));
  if (!hits.length) return false;
  if (!FOOD_HINT.test(title) && !/^file:/i.test(candidate.title || "") && !/cuisine|dish|food|snack|meal|stew|soup/i.test(title)) {
    return false;
  }
  return true;
}

async function searchCommons(query, dish, country) {
  const cacheKey = `cm:${query}`;
  if (queryCache.has(cacheKey)) return queryCache.get(cacheKey);
  const qs = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "20",
    gsrsearch: `${query} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata|size",
    iiurlwidth: "1280",
    origin: "*",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
    headers: { "User-Agent": UA, "Api-User-Agent": UA },
  });
  let rows = [];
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
      const title = p.title || "";
      rows.push({
        url: info.thumburl || info.url,
        title,
        score: scoreCandidate(title, dish, country),
      });
    }
  } else if (res.status === 429) {
    await sleep(2500);
  }
  queryCache.set(cacheKey, rows);
  return rows;
}

async function searchWikipediaThumb(title, dish, country) {
  const cacheKey = `wp:${title}`;
  if (queryCache.has(cacheKey)) return queryCache.get(cacheKey);
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  let rows = [];
  if (res.ok) {
    const data = await res.json();
    const u = data?.originalimage?.source || data?.thumbnail?.source;
    const description = `${data?.description || ""} ${data?.extract || ""}`;
    const fileHint = String(u || "");
    const t = `${description} ${fileHint}`;
    const foodWiki = FOOD_HINT.test(description) || /cuisine|dish|food|snack|meal|stew|soup|bread|cake/i.test(description);
    if (u && foodWiki && !BAD_TITLE_RE.test(`${data?.title || ""} ${description} ${fileHint}`)) {
      rows = [{ url: u, title: `${data?.title || title} ${description}`.trim(), score: scoreCandidate(`${data?.title || title} ${description} ${fileHint}`, dish, country) + 2 }];
    }
  }
  queryCache.set(cacheKey, rows);
  return rows;
}

function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50)
    return { ext: "webp", mime: "image/webp" };
  return null;
}

async function downloadValidate(imageUrl) {
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < MIN_BYTES) return null;
  const kind = sniffImage(buf);
  if (!kind) return null;
  return { buf, ...kind };
}

async function uploadToStorage(slug, file) {
  const safe = String(slug || "recipe")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  const path = `recipe-images/relevance/${safe}.${file.ext}`;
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
  if (!put.ok) throw new Error(`upload ${put.status}: ${(await put.text()).slice(0, 160)}`);
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function findBetter(recipe) {
  const dish = cleanDishName(recipe.name);
  const queries = [...new Set([dish, `${dish} ${recipe.country || ""}`.trim(), `${dish} food`].filter(Boolean))];
  const seen = new Set();
  const all = [];
  try {
    const wiki = await searchWikipediaThumb(dish, dish, recipe.country);
    for (const row of wiki) all.push(row);
  } catch {
    /* continue */
  }
  for (const q of queries) {
    try {
      const rows = await searchCommons(q, dish, recipe.country);
      for (const row of rows) {
        const base = String(row.url).split("?")[0];
        if (seen.has(base) || usedUrls.has(base)) continue;
        seen.add(base);
        all.push(row);
      }
    } catch {
      /* continue */
    }
    await sleep(80);
  }
  all.sort((a, b) => (b.score || 0) - (a.score || 0));
  return all.find((c) => acceptCandidate(c, dish)) || null;
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,image_url&status=eq.published&noindex=eq.false"
);

const groups = new Map();
for (const r of recipes) {
  if (!r.image_url) continue;
  const groupKey = /unsplash\.com/i.test(r.image_url)
    ? `unsplash:${unsplashId(r.image_url) || r.image_url}`
    : baseUrl(r.image_url);
  if (!groups.has(groupKey)) groups.set(groupKey, []);
  groups.get(groupKey).push(r);
}
const duplicateSlugs = new Set();
for (const rows of groups.values()) {
  if (rows.length < 2) continue;
  for (const row of rows.slice(1)) duplicateSlugs.add(row.slug);
}

function priority(recipe) {
  const host = hostOf(recipe.image_url);
  const thin = THIN.has(recipe.country);
  const unsplash = /unsplash\.com/i.test(recipe.image_url || "");
  const fragile = FRAGILE_HOSTS.has(host);
  const dup = duplicateSlugs.has(recipe.slug);
  if (thin && (unsplash || fragile || dup)) return 1;
  if (dup) return 2;
  if (fragile) return 3;
  if (unsplash) return 4;
  return 9;
}

const queue = recipes
  .filter((r) => priority(r) < 9 && !doneIds.has(r.id))
  .sort((a, b) => priority(a) - priority(b) || a.slug.localeCompare(b.slug))
  .slice(0, LIMIT);

console.log(
  JSON.stringify(
    {
      published: recipes.length,
      queue: queue.length,
      dry: DRY,
      byPriority: queue.reduce((acc, r) => {
        const p = String(priority(r));
        acc[p] = (acc[p] || 0) + 1;
        return acc;
      }, {}),
    },
    null,
    2
  )
);

let updated = 0;
let skipped = 0;
let index = 0;

async function processOne(recipe, i) {
  const label = `[${i + 1}/${queue.length}] ${recipe.slug}`;
  try {
    const candidate = await findBetter(recipe);
    if (!candidate) {
      skipped += 1;
      failed.push({ id: recipe.id, slug: recipe.slug, reason: "no_confident_commons_match" });
      console.log(`${label} ... SKIP no confident match`);
      return;
    }
    const file = await downloadValidate(candidate.url);
    if (!file) {
      skipped += 1;
      failed.push({ id: recipe.id, slug: recipe.slug, reason: "download_failed", title: candidate.title });
      console.log(`${label} ... SKIP download`);
      return;
    }
    const publicUrl = DRY ? candidate.url : await uploadToStorage(recipe.slug, file);
    if (!DRY) {
      const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${recipe.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ image_url: publicUrl }),
      });
      if (!patch.ok) throw new Error(`patch ${patch.status}`);
    }
    usedUrls.add(String(candidate.url).split("?")[0]);
    filled.push({
      id: recipe.id,
      slug: recipe.slug,
      name: recipe.name,
      country: recipe.country,
      from: recipe.image_url,
      to: publicUrl,
      title: candidate.title,
      score: candidate.score,
    });
    doneIds.add(recipe.id);
    updated += 1;
    console.log(`${label} ... OK ${candidate.title} (${candidate.score})`);
  } catch (err) {
    skipped += 1;
    failed.push({ id: recipe.id, slug: recipe.slug, reason: String(err.message || err) });
    console.log(`${label} ... FAIL ${err.message || err}`);
  }
}

async function worker() {
  while (index < queue.length) {
    const i = index++;
    await processOne(queue[i], i);
    if (i % 8 === 0) saveProgress();
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
saveProgress();

const report = {
  dryRun: DRY,
  queued: queue.length,
  updated,
  skipped,
  filled: filled.slice(-queue.length),
};
mkdirSync("output", { recursive: true });
writeFileSync(resolve("output/image-relevance-repair.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ queued: queue.length, updated, skipped, dry: DRY }, null, 2));
