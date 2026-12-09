/**
 * Replace proven inauthentic Tanzania recipe hero images with researched
 * Wikimedia Commons dish photos. Uploads versioned files to Supabase storage.
 *
 * node scripts/_fix-tanzania-inauthentic-images.mjs
 * node scripts/_fix-tanzania-inauthentic-images.mjs --slug=mchuzi-biringani-tanzania
 * node scripts/_fix-tanzania-inauthentic-images.mjs --dry-run
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const DRY = Boolean(args["dry-run"]);
const ONLY = args.slug ? String(args.slug) : null;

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
const UA = "LadhaQuestTanzaniaImageFix/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const BUCKET = "recipe-uploads";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Research notes (2026-12-09):
 * - mchuzi-biringani / mchemsho / dafu were showing a B&W portrait of Chinese
 *   writer Yu Dafu (name collision with Swahili "dafu" = young coconut).
 * - Several other TZ pages had unrelated Commons thumbs (boats, people, cookware,
 *   bamboo groundnut shelling, disaster exercise photos).
 */
const FIXES = [
  {
    slug: "mchuzi-biringani-tanzania",
    why: "Was Yu Dafu portrait (via dafu donor). Need eggplant/tomato/coconut curry — often served with chapati on the Swahili coast.",
    candidates: [
      "File:Aubergine curry with chapati (1557720545).jpg",
      "File:Aubergine & Potato curry (506336160).jpg",
      "File:Tomato Eggplant Stew (140491417).jpeg",
      "File:Auberginen-Kartoffel-Curry (7214423280).jpg",
      "File:Eggplant with onion curry (1).jpg",
      "File:Brinjal Curry.jpg",
    ],
    search: ["aubergine curry chapati", "eggplant tomato stew", "brinjal curry"],
    accept: /(aubergine|eggplant|brinjal|curry|stew|tomato)/i,
    reject: /portrait|person|map|logo|boat|yacht|anchorman|exercise|disaster/i,
  },
  {
    slug: "mchemsho-tanzania",
    why: "Same Yu Dafu portrait donor. Need boiled meat + green bananas + mixed vegetables stew.",
    candidates: [
      "File:Cooked bananas with meat and vegetables.JPG",
      "File:Ndizi nyama.jpg",
      "File:Balanced-diet-ugali-vegetables-meat-stew.jpg",
      "File:Roast bananas with meat.JPG",
      "File:Tanzania food - Ndizi na kitimoto cha kukaanga.jpg",
      "File:A typical Tanzania dinner.JPG",
    ],
    search: ["cooked bananas meat vegetables Tanzania", "ndizi nyama", "ugali vegetables meat stew"],
    accept: /(banana|ndizi|meat|stew|vegetable|ugali|beef)/i,
    reject: /portrait|person|map|logo|boat|coconut water|dafu/i,
  },
  {
    slug: "dafu-tanzania",
    why: "Name collision: image is Chinese author Yu Dafu, not young coconut (dafu).",
    candidates: [
      "File:Young coconut.jpg",
      "File:Coconut water.jpg",
      "File:Fresh coconut.jpg",
      "File:Coconut ready to drink.JPG",
      "File:Drinking coconut.jpg",
      "File:Coconut (Cocos nucifera) fresh.jpg",
      "File:Green coconut.jpg",
      "File:Kelapa muda.jpg",
    ],
    search: ["young coconut drink", "fresh green coconut water", "kelapa muda", "dafu coconut"],
    accept: /(coconut|kelapa|nazi|coco)/i,
    reject: /portrait|person|yu dafu|map|logo|curry|stew|meat/i,
  },
  {
    slug: "mchuzi-wa-samaki-tanzania",
    why: "Image is Bambara groundnut deshelling in Singida — not fish coconut curry.",
    candidates: [
      "File:African Dish Ugali with Tilapia.jpg",
      "File:Fish and vegetable.jpg",
      "File:Fish from lake Tanganyika with rice and beans.jpg",
      "File:THE TANZANIAN FOOD.jpg",
      "File:Coconut fish curry.jpg",
      "File:Fish curry.jpg",
    ],
    search: ["Tanzanian fish curry coconut", "tilapia ugali Tanzania", "fish coconut curry Africa"],
    accept: /(fish|tilapia|samaki|seafood|curry)/i,
    reject: /portrait|groundnut|bambara|deshell|boat|anchorman|map/i,
  },
  {
    slug: "pilau-tanzania",
    why: "Image is Tanzania Pandemic Disaster Response Exercise — not pilau rice.",
    candidates: [
      "File:Traditional Tanzanian food - pilau kuku, mishkaki, ndizi, &c..JPG",
      "File:Biryani ya Nyama ya Ng'ombe.jpg",
      "File:Chicken Biriani with onion slices and Lettuce.JPG",
      "File:Polu.jpg",
      "File:Pilau.jpg",
      "File:East African pilau.jpg",
    ],
    search: ["Tanzanian pilau", "pilau kuku Tanzania", "East African pilau rice"],
    accept: /(pilau|biryani|biriani|polu|rice)/i,
    reject: /portrait|pandemic|disaster|exercise|boat|anchorman|map/i,
  },
  {
    slug: "pweza-wa-nazi-tanzania",
    why: "Image is traditional cookware, not octopus in coconut.",
    candidates: [
      "File:Octopus curry.jpg",
      "File:Pweza.jpg",
      "File:Octopus stew.jpg",
      "File:Seafood coconut curry.jpg",
      "File:Grilled octopus.jpg",
      "File:Pulpo en salsa.jpg",
    ],
    search: ["octopus coconut curry", "pweza nazi", "octopus stew Africa", "octopus curry"],
    accept: /(octopus|pweza|pulpo|seafood)/i,
    reject: /portrait|cookware|pot\b|pan\b|boat|map|anchorman/i,
  },
  {
    slug: "tangawizi-tanzania",
    why: "Image is ugali and mlenda — not ginger juice drink.",
    candidates: [
      "File:Ginger juice.jpg",
      "File:Fresh ginger drink.jpg",
      "File:Ginger tea.jpg",
      "File:Tangawizi.jpg",
      "File:Fresh ginger root.jpg",
      "File:Ginger lemonade.jpg",
    ],
    search: ["ginger juice drink", "fresh ginger drink Africa", "tangawizi", "ginger lemonade"],
    accept: /(ginger|tangawizi|zanjabil|drink|juice|lemonade)/i,
    reject: /ugali|mlenda|stew|meat|portrait|map/i,
  },
  {
    slug: "urojo-mix-zanzibar-stonetown",
    why: "Image is a boat docking at Bagamoyo — not Zanzibar Mix soup.",
    candidates: [
      "File:Urojo Zanzibar 112018.jpg",
      "File:Zanzibar mix.jpg",
      "File:Urojo.jpg",
    ],
    search: ["Urojo Zanzibar", "Zanzibar mix soup"],
    accept: /(urojo|zanzibar mix|soup|broth)/i,
    reject: /boat|ark|dock|bagamoyo|anchorman|portrait|map/i,
  },
  {
    slug: "urojo-zanzibar-mix-tanzania",
    why: "Image is Anchorman cast photo — not urojo.",
    candidates: [
      "File:Urojo Zanzibar 112018.jpg",
      "File:Zanzibar mix.jpg",
      "File:Urojo.jpg",
    ],
    search: ["Urojo Zanzibar", "Zanzibar mix soup"],
    accept: /(urojo|zanzibar mix|soup|broth)/i,
    reject: /boat|ark|dock|anchorman|cast|portrait|map/i,
  },
  {
    slug: "vitumbua-tanzania",
    why: "Image is mishkaki/chipsi/kachumbari platter — not coconut rice pancakes.",
    candidates: [
      "File:Vitumbua.jpg",
      "File:Vitumbua 1.jpg",
      "File:Vitumbua 2.jpg",
      "File:Vitumbua pancakes.jpg",
      "File:Rice pancakes East Africa.jpg",
    ],
    search: ["Vitumbua Tanzania", "vitumbua coconut rice pancakes", "Category:Vitumbua"],
    accept: /(vitumbua|pancake|rice cake|muffin|cake)/i,
    reject: /mishkaki|chipsi|kachumbari|skewers|portrait|map/i,
  },
];

function strip(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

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
          description: strip(meta.ImageDescription?.value || "").slice(0, 280),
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
      gsrlimit: "12",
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
          description: strip(meta.ImageDescription?.value || "").slice(0, 280),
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
  if (buf.length < 12_000) return null;
  let ext = "jpg";
  if (mime.includes("png")) ext = "png";
  else if (mime.includes("webp")) ext = "webp";
  else if (mime.includes("jpeg")) ext = "jpg";
  return { buf, mime, ext };
}

function passesFilters(c, fix) {
  const blob = `${c.title} ${c.description}`;
  if (fix.reject?.test(blob)) return false;
  if (fix.accept && !fix.accept.test(blob)) return false;
  return true;
}

async function pickCandidate(fix) {
  for (const title of fix.candidates) {
    const c = await resolveFile(title);
    await sleep(400);
    if (c.missing) {
      console.log(`  miss ${title}`);
      continue;
    }
    if (!passesFilters(c, fix) && c.description) {
      // Still allow curated candidate titles even if description is thin
      const titleOk = fix.accept?.test(c.title) ?? true;
      if (!titleOk || fix.reject?.test(c.title)) {
        console.log(`  reject curated ${title}`);
        continue;
      }
    }
    let file = await download(c.url);
    if (!file && c.fullUrl) file = await download(c.fullUrl);
    if (!file) {
      console.log(`  download fail ${title}`);
      continue;
    }
    return { ...c, file };
  }

  for (const q of fix.search || []) {
    const hits = await commonsSearch(q);
    await sleep(600);
    for (const h of hits) {
      if (!passesFilters(h, fix)) continue;
      const file = await download(h.url);
      if (!file) continue;
      return { ...h, file };
    }
  }
  return null;
}

async function getRecipe(slug) {
  const res = await fetch(
    `${url}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}&select=id,slug,name,country,image_url,summary&limit=1`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  );
  const rows = await res.json();
  return Array.isArray(rows) ? rows[0] : null;
}

async function applyFix(fix, recipe, candidate) {
  const path = `recipe-images/backfill/${recipe.slug}-auth-v1.${candidate.file.ext}`;
  const publicUrl = `${url}/storage/v1/object/public/${BUCKET}/${path}`;

  if (DRY) {
    return { dryRun: true, wouldUpload: path, source: candidate.title };
  }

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

  const patch = await fetch(`${url}/rest/v1/recipes?id=eq.${recipe.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ image_url: publicUrl }),
  });
  if (!patch.ok) throw new Error(`patch ${patch.status} ${(await patch.text()).slice(0, 200)}`);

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

  return { now: publicUrl, source: candidate.title, license: candidate.license };
}

const targets = ONLY ? FIXES.filter((f) => f.slug === ONLY) : FIXES;
if (!targets.length) {
  console.error("No matching fix targets");
  process.exit(1);
}

const report = [];
for (const fix of targets) {
  console.log(`\n=== ${fix.slug} ===`);
  console.log(fix.why);
  const recipe = await getRecipe(fix.slug);
  if (!recipe) {
    console.log("  recipe not found");
    report.push({ slug: fix.slug, status: "missing" });
    continue;
  }
  console.log(`  before: ${recipe.image_url}`);
  const candidate = await pickCandidate(fix);
  if (!candidate) {
    console.log("  no suitable Commons image");
    report.push({ slug: fix.slug, status: "no-candidate", before: recipe.image_url });
    continue;
  }
  console.log(`  picked: ${candidate.title} (${candidate.file.buf.length} bytes)`);
  try {
    const result = await applyFix(fix, recipe, candidate);
    report.push({
      slug: fix.slug,
      name: recipe.name,
      status: DRY ? "dry-run" : "fixed",
      before: recipe.image_url,
      ...result,
      description: candidate.description,
    });
    console.log(`  ok: ${result.now || result.wouldUpload}`);
  } catch (e) {
    console.log(`  error: ${e.message}`);
    report.push({ slug: fix.slug, status: "error", error: e.message });
  }
  await sleep(500);
}

mkdirSync("output", { recursive: true });
const outPath = `output/tanzania-image-auth-fix-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(outPath, JSON.stringify({ dry: DRY, at: new Date().toISOString(), report }, null, 2));
console.log(`\nWrote ${outPath}`);
console.log(JSON.stringify(report, null, 2));
