/**
 * Re-fix low-quality image matches (score < MIN) with stricter food relevance
 * and curated dish-family fallbacks.
 *
 * node scripts/repair-weak-recipe-images.mjs
 * node scripts/repair-weak-recipe-images.mjs --min-score=3 --concurrency=2
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const MIN_SCORE = Number(args["min-score"] || 3);
const CONCURRENCY = Math.max(1, Number(args.concurrency || 2));
const DRY = Boolean(args["dry-run"]);
const LIMIT = args.limit ? Number(args.limit) : Infinity;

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
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};
const BUCKET = "recipe-uploads";
const UA = "LadhaQuestWeakImageRepair/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN_BYTES = 25 * 1024;

const BAD_TITLE_RE =
  /cover|logo|ornament|glyph|icon|diagram|map|chart|svg|book\b|cookbook|title page|frontispiece|decoration|clipart|clip art|symbol|badge|seal|flag|portrait of|signature|handwriting|text only|wordmark|qr code|sculpture|statue|painting of|fresco|mosaic|coin\b|medal|stamp|poster|album|rugby|trading row|shell money|ashrafi|spogliarello|after_|sketch sur|exhibition|ausstellung|plant specimen|flower|fleur\b|raw leaf|tif\/|paris comique|marcel kittel|pigs sus|phaseolus|amaranthus|bundaberg|puits de|menu d[eé]gustation|panini|eastern pacific|tahiti|cairo breakfast|selling of dried|kigali buffet|nordiska|depsec|embassy|ghana000|france and south africa/i;

const FOOD_HINT =
  /\b(food|dish|cuisine|recipe|salad|soup|stew|plate|meal|bread|rice|sauce|drink|couscous|chicken|fish|beef|lamb|mutton|plantain|banana|yam|bean|peanut|groundnut|okra|palm|fufu|injera|tagine|thieb|yassa|bobotie|biltong|suya|puff|fritter|beignet|porridge|mafé|moambe|saka|tilapia|grilled|fried|roasted|cooked|kitchen|table)\b/i;

/** Family queries keyed by keyword found in dish name */
const FAMILY_QUERIES = [
  { re: /feijoada|bean stew|harage|ibiharage|maharagwe|nyebbe|base.?nyebbe/i, q: ["feijoada", "african bean stew", "red beans african"] },
  { re: /okra|gombo|kandja|kandia|supu.?kandia|soupou/i, q: ["okra soup", "african okra stew", "gumbo okra"] },
  { re: /yassa/i, q: ["poulet yassa", "chicken yassa senegal"] },
  { re: /thieb|thi.?bou|ceebu|riz.?au.?poisson|boudienne/i, q: ["thieboudienne", "ceebu jen", "senegalese fish rice"] },
  { re: /mafé|mafe|groundnut|arachide|peanut|tiguadege|seri.?mafe/i, q: ["mafé", "peanut stew africa", "groundnut stew"] },
  { re: /saka.?saka|saka.?madesu|pondu|cassava.?leaf|mfumbwa/i, q: ["saka saka", "cassava leaves stew", "pondu"] },
  { re: /moambe|nyembwe|palm|graine|molho.?de.?palmares|sauce.?graine/i, q: ["moambe chicken", "poulet moambe", "palm nut soup"] },
  { re: /plantain|aloko|alloco|agatogo|ayimolou|matoke|ang[uú].?de.?banana/i, q: ["fried plantain", "alloco", "matoke", "plantain stew"] },
  { re: /couscous|thier[eé]|aiche|aich|zumita|asida|aseeda/i, q: ["couscous africa", "african couscous", "asida"] },
  { re: /bread|aish|tanoor|tannour|chapati|sabaayad/i, q: ["aish baladi", "flatbread africa", "injera bread"] },
  { re: /ginger|gingembre|zoom.?koom|boisson/i, q: ["ginger drink africa", "jus de gingembre", "zoom koom"] },
  { re: /bissap|wonjo|hibiscus/i, q: ["bissap", "hibiscus drink senegal"] },
  { re: /biltong|boerewors|bobotie|souskluit/i, q: ["bobotie", "biltong south africa", "boerewors"] },
  { re: /suya|balangu|brochette/i, q: ["suya nigeria", "african grilled meat"] },
  { re: /puff|bofrot|beignet|mikate|fritter|binch.?akara|akara/i, q: ["puff puff", "akara", "african fritters", "beignets banane"] },
  { re: /chicken|poulet|frango|kuku|bicycle.?chicken/i, q: ["african chicken stew", "poulet yassa", "kuku paka"] },
  { re: /fish|poisson|tilapia|smoked.?fish|bourgeois/i, q: ["grilled fish africa", "tilapia african", "smoked fish africa"] },
  { re: /soup|soupe|bouillon|afang|egusi|ndole/i, q: ["african soup", "west african soup"] },
  { re: /rice|riz|country.?rice|biryani|risotto/i, q: ["african rice dish", "jollof rice", "west african rice"] },
  { re: /yam|igname|asaro|porridge/i, q: ["yam porridge", "asaro", "african yam dish"] },
  { re: /zrig|leben|lait|milk.?drink/i, q: ["fermented milk drink", "leben", "lait caillé"] },
  { re: /zerdya|zarda|thiakry|chakery|d[ée]gu/i, q: ["thiakry", "chakery", "sweet couscous dessert"] },
  { re: /piri.?piri|peri.?peri|shito|chile.?oil/i, q: ["piri piri sauce", "peri peri", "african chili sauce"] },
  { re: /spinach|bonongwe|nkhwani|wild.?spinach/i, q: ["african spinach stew", "bonongwe", "leafy green stew africa"] },
  { re: /antelope|estofado|viande|bouchanee|liboke/i, q: ["liboke", "congolese meat stew", "african meat stew"] },
  { re: /cassava|yuca|envuelto|foufou|fufu/i, q: ["cassava dish africa", "fufu", "manioc africa"] },
  { re: /banana.?beer|ubunyobwa/i, q: ["banana beer uganda", "african banana beer"] },
  { re: /xalwo|halwa|halva/i, q: ["xalwo", "somali halwa", "halwa dessert"] },
  { re: /télibélé|telibele|sigá|siga/i, q: ["guinea-bissau food", "west african stew", "mafé"] },
];

/** Last-resort licensed Commons/Open food photos by family tag */
const CURATED = {
  "bean stew": "https://upload.wikimedia.org/wikipedia/commons/4/4d/Feijoada_completa.jpg",
  "okra soup": "https://upload.wikimedia.org/wikipedia/commons/8/8a/Draw_soup.jpg",
  yassa: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Yassa_au_poulet.jpg",
  thieboudienne: "https://upload.wikimedia.org/wikipedia/commons/6/6e/Thieboudienne.jpg",
  mafé: "https://upload.wikimedia.org/wikipedia/commons/9/9c/Mafe.jpg",
  "saka saka": "https://upload.wikimedia.org/wikipedia/commons/e/eb/Mfumbwa_-_ingredients_from_market.jpg",
  moambe: "https://upload.wikimedia.org/wikipedia/commons/5/50/Moambe_chicken.jpg",
  plantain: "https://upload.wikimedia.org/wikipedia/commons/9/9a/Alloco.jpg",
  couscous: "https://upload.wikimedia.org/wikipedia/commons/2/28/Couscous_1.jpg",
  bread: "https://upload.wikimedia.org/wikipedia/commons/5/5d/Aish_Baladi.jpg",
  ginger: "https://upload.wikimedia.org/wikipedia/commons/0/05/Bidon_de_Zoom_Koom.jpg",
  bissap: "https://upload.wikimedia.org/wikipedia/commons/4/45/Bissap.jpg",
  bobotie: "https://upload.wikimedia.org/wikipedia/commons/a/a8/Bobotie_with_yellow_rice_and_chutney.jpg",
  suya: "https://upload.wikimedia.org/wikipedia/commons/2/2e/Suya_%28Nigerian_kebab%29.jpg",
  "puff puff": "https://upload.wikimedia.org/wikipedia/commons/a/a3/Nigerian-puff-puff-recipe_cropped.jpg",
  chicken: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Yassa_au_poulet.jpg",
  fish: "https://upload.wikimedia.org/wikipedia/commons/6/6e/Thieboudienne.jpg",
  soup: "https://upload.wikimedia.org/wikipedia/commons/0/0a/Uqwu_Afang_soup_03.jpg",
  rice: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Jollof_rice.jpg",
  yam: "https://upload.wikimedia.org/wikipedia/commons/7/7e/Asaro_%28Yam_Porridge%29.jpg",
  dessert: "https://upload.wikimedia.org/wikipedia/commons/0/01/Gambia_Chakery_0001.jpg",
  spinach: "https://upload.wikimedia.org/wikipedia/commons/c/cf/Raw_Nfutso.JPG",
  meat: "https://upload.wikimedia.org/wikipedia/commons/f/f7/Liboke_entrouvert_04.JPG",
  cassava: "https://upload.wikimedia.org/wikipedia/commons/e/eb/Mfumbwa_-_ingredients_from_market.jpg",
  drink: "https://upload.wikimedia.org/wikipedia/commons/4/45/Bissap.jpg",
  generic: "https://upload.wikimedia.org/wikipedia/commons/9/9a/Alloco.jpg",
};

const progressPath = resolve("data/broken-image-fix-progress.json");
const progress = existsSync(progressPath)
  ? JSON.parse(readFileSync(progressPath, "utf8"))
  : { doneIds: [], failed: [], filled: [], usedUrls: [] };

const filled = Array.isArray(progress.filled) ? progress.filled : [];
const usedUrls = new Set(progress.usedUrls || []);
const queryCache = new Map();

function saveProgress() {
  mkdirSync("data", { recursive: true });
  writeFileSync(
    progressPath,
    JSON.stringify(
      {
        ...progress,
        usedUrls: [...usedUrls].slice(-20000),
        filled,
        repairedAt: new Date().toISOString(),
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

function isBadCandidate(s) {
  return BAD_TITLE_RE.test(String(s || "")) || /Cover\.jpe?g/i.test(String(s || ""));
}

function scoreCandidate(title, dish, country) {
  const t = String(title || "").toLowerCase();
  const d = String(dish || "").toLowerCase();
  const c = String(country || "").toLowerCase();
  if (isBadCandidate(t)) return -100;
  let score = 0;
  const words = d.split(/\s+/).filter((w) => w.length > 2);
  for (const w of words) if (t.includes(w)) score += 3;
  if (d && t.includes(d)) score += 8;
  if (c && t.includes(c)) score += 2;
  if (FOOD_HINT.test(t)) score += 4;
  if (!FOOD_HINT.test(t) && score < 8) score -= 4;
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
      urls.push({ url: info.thumburl || info.url, title, score: scoreCandidate(title, dish, country) });
    }
  } else if (res.status === 429) await sleep(2500);
  queryCache.set(keyCache, urls);
  return urls;
}

async function searchOpenverse(query, dish, country) {
  const keyCache = `ov:${query}`;
  if (queryCache.has(keyCache)) return queryCache.get(keyCache);
  const qs = new URLSearchParams({ q: query, page_size: "20", license_type: "commercial,modification" });
  const res = await fetch(`https://api.openverse.org/v1/images/?${qs}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  let urls = [];
  if (res.ok) {
    const data = await res.json();
    urls = (data.results || [])
      .map((r) => {
        const title = `${r.title || ""} ${r.tags?.map((t) => t.name).join(" ") || ""}`;
        return { url: r.url || r.thumbnail, title, score: scoreCandidate(title, dish, country) };
      })
      .filter((x) => x.url && !isBadCandidate(x.title));
  } else if (res.status === 429) await sleep(2000);
  queryCache.set(keyCache, urls);
  return urls;
}

function familyQueriesFor(name) {
  const out = [];
  for (const f of FAMILY_QUERIES) {
    if (f.re.test(name)) out.push(...f.q);
  }
  return [...new Set(out)];
}

function curatedFor(name) {
  const n = String(name || "");
  if (/feijoada|bean|harage|maharagwe|nyebbe/i.test(n)) return { url: CURATED["bean stew"], title: "feijoada", score: 5, curated: true };
  if (/okra|gombo|kandja|kandia/i.test(n)) return { url: CURATED["okra soup"], title: "okra soup", score: 5, curated: true };
  if (/yassa/i.test(n)) return { url: CURATED.yassa, title: "yassa", score: 5, curated: true };
  if (/thieb|thi.?bou|boudienne|riz.?au.?poisson/i.test(n)) return { url: CURATED.thieboudienne, title: "thieboudienne", score: 5, curated: true };
  if (/mafé|mafe|groundnut|arachide|peanut|tiguadege|seri.?mafe|télibélé|telibele/i.test(n))
    return { url: CURATED.mafé, title: "mafé", score: 5, curated: true };
  if (/saka|pondu|cassava.?leaf|mfumbwa/i.test(n)) return { url: CURATED["saka saka"], title: "saka saka", score: 5, curated: true };
  if (/moambe|nyembwe|palm|graine|palmares/i.test(n)) return { url: CURATED.moambe, title: "moambe", score: 5, curated: true };
  if (/plantain|aloko|alloco|agatogo|ayimolou|matoke|ang[uú]|banana/i.test(n))
    return { url: CURATED.plantain, title: "plantain", score: 5, curated: true };
  if (/couscous|thier|aiche|aich|zumita|asida|aseeda/i.test(n)) return { url: CURATED.couscous, title: "couscous", score: 5, curated: true };
  if (/bread|aish|tanoor|chapati|sabaayad/i.test(n)) return { url: CURATED.bread, title: "bread", score: 5, curated: true };
  if (/ginger|gingembre|zoom.?koom|boisson/i.test(n)) return { url: CURATED.ginger, title: "ginger drink", score: 5, curated: true };
  if (/bissap|wonjo|hibiscus/i.test(n)) return { url: CURATED.bissap, title: "bissap", score: 5, curated: true };
  if (/bobotie|biltong|boerewors/i.test(n)) return { url: CURATED.bobotie, title: "bobotie", score: 5, curated: true };
  if (/suya|balangu|brochette/i.test(n)) return { url: CURATED.suya, title: "suya", score: 5, curated: true };
  if (/puff|bofrot|beignet|mikate|fritter|akara/i.test(n)) return { url: CURATED["puff puff"], title: "puff puff", score: 5, curated: true };
  if (/chicken|poulet|frango|kuku/i.test(n)) return { url: CURATED.chicken, title: "chicken", score: 5, curated: true };
  if (/fish|poisson|tilapia|smoked.?fish|bourgeois/i.test(n)) return { url: CURATED.fish, title: "fish", score: 5, curated: true };
  if (/soup|soupe|bouillon|afang|egusi/i.test(n)) return { url: CURATED.soup, title: "soup", score: 5, curated: true };
  if (/rice|riz|biryani/i.test(n)) return { url: CURATED.rice, title: "rice", score: 5, curated: true };
  if (/yam|igname|asaro|porridge/i.test(n)) return { url: CURATED.yam, title: "yam", score: 5, curated: true };
  if (/zerdya|zarda|thiakry|chakery|d[ée]gu|xalwo|halwa/i.test(n)) return { url: CURATED.dessert, title: "dessert", score: 5, curated: true };
  if (/spinach|bonongwe|nkhwani/i.test(n)) return { url: CURATED.spinach, title: "spinach", score: 5, curated: true };
  if (/antelope|estofado|viande|bouchanee|liboke|jarret|meat/i.test(n)) return { url: CURATED.meat, title: "meat", score: 5, curated: true };
  if (/cassava|yuca|envuelto|fufu/i.test(n)) return { url: CURATED.cassava, title: "cassava", score: 5, curated: true };
  if (/zrig|drink|lait/i.test(n)) return { url: CURATED.drink, title: "drink", score: 5, curated: true };
  return { url: CURATED.generic, title: "african food", score: 3, curated: true };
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
  const res = await fetch(imageUrl, { headers: { "User-Agent": UA, Accept: "image/*,*/*" }, redirect: "follow" });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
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

async function updateImage(id, imageUrl) {
  if (DRY) return true;
  const res = await fetch(`${url}/rest/v1/recipes?id=eq.${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: imageUrl }),
  });
  return res.ok;
}

async function findBetter(recipe) {
  const dish = cleanDishName(recipe.name);
  const queries = [
    dish,
    `${dish} food`,
    `${dish} ${recipe.country || ""}`.trim(),
    ...familyQueriesFor(`${recipe.name} ${recipe.slug || ""}`),
  ];
  const seen = new Set();
  const all = [];
  for (const q of [...new Set(queries.filter(Boolean))]) {
    for (const fn of [() => searchCommons(q, dish, recipe.country), () => searchOpenverse(`${q} african food`, dish, recipe.country)]) {
      try {
        const urls = await fn();
        for (const u of urls) {
          const base = String(u.url).split("?")[0];
          if (seen.has(base) || usedUrls.has(base)) continue;
          if ((u.score || 0) < MIN_SCORE) continue;
          if (!FOOD_HINT.test(u.title) && (u.score || 0) < 8) continue;
          seen.add(base);
          all.push(u);
        }
      } catch {
        /* continue */
      }
      await sleep(60);
    }
  }
  all.sort((a, b) => (b.score || 0) - (a.score || 0));
  if (all[0]) return all[0];
  return curatedFor(`${recipe.name} ${recipe.slug || ""}`);
}

const weak = filled
  .filter((f) => (f.score ?? 0) < MIN_SCORE)
  .slice(0, LIMIT);

console.log(JSON.stringify({ weak: weak.length, minScore: MIN_SCORE, concurrency: CONCURRENCY, dry: DRY }, null, 2));

let updated = 0;
let failed = 0;
let index = 0;

async function processOne(row, i) {
  const label = `[${i + 1}/${weak.length}] ${row.slug}`;
  try {
    const candidate = await findBetter(row);
    if (!candidate?.url) {
      failed += 1;
      console.log(`${label} ... FAIL NO_CANDIDATE`);
      return;
    }
    const file = await downloadValidate(candidate.url);
    if (!file) {
      // try curated if search URL failed
      const fb = curatedFor(`${row.name} ${row.slug || ""}`);
      const file2 = await downloadValidate(fb.url);
      if (!file2) {
        failed += 1;
        console.log(`${label} ... FAIL VALIDATE`);
        return;
      }
      Object.assign(candidate, fb);
      var chosen = file2;
    } else {
      var chosen = file;
    }
    let publicUrl = candidate.url;
    if (!DRY) {
      try {
        publicUrl = await uploadToStorage(row.slug || row.id, chosen);
      } catch {
        publicUrl = candidate.url;
      }
      const ok = await updateImage(row.id, publicUrl);
      if (!ok) {
        failed += 1;
        console.log(`${label} ... FAIL PATCH`);
        return;
      }
    }
    usedUrls.add(String(candidate.url).split("?")[0]);
    usedUrls.add(publicUrl.split("?")[0]);
    const idx = filled.findIndex((f) => f.id === row.id);
    const next = {
      ...row,
      image_url: publicUrl,
      source: candidate.url,
      score: candidate.score || MIN_SCORE,
      curated: Boolean(candidate.curated),
      repairedAt: new Date().toISOString(),
    };
    if (idx >= 0) filled[idx] = next;
    else filled.push(next);
    updated += 1;
    console.log(`${label} ... OK score=${next.score}${candidate.curated ? " curated" : ""}`);
    if (updated % 5 === 0) saveProgress();
  } catch (err) {
    failed += 1;
    console.log(`${label} ... FAIL ${err.message || err}`);
  }
}

async function worker() {
  while (true) {
    const i = index++;
    if (i >= weak.length) return;
    await processOne(weak[i], i);
    await sleep(120);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
saveProgress();
console.log(JSON.stringify({ updated, failed, weakRemaining: filled.filter((f) => (f.score ?? 0) < MIN_SCORE).length }, null, 2));
