/**
 * Insert thin-hub depth recipes, publish them after the T11 gate, and repair
 * confirmed hero-image mismatches with visually checked Commons photos.
 *
 *   node scripts/apply-thin-depth-and-hero-repairs.mjs --dry-run
 *   node scripts/apply-thin-depth-and-hero-repairs.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");
const BUCKET = "recipe-uploads";
const CANDIDATES = resolve(root, "tmp/repair-candidates");

function loadEnv() {
  return Object.fromEntries(
    readFileSync(resolve(root, ".env"), "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

const env = { ...loadEnv(), ...process.env };
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL / secret key");
  process.exit(1);
}

const ISO = {
  Gabon: "GA",
  "Republic of the Congo": "CG",
  Tanzania: "TZ",
  Uganda: "UG",
};

const INGREDIENT_REMAP = {
  sorrel: "Ngai Ngai leaves",
  termite: "clean and washed white ants",
};

const DEPTH_HEROES = {
  "capitaine-braise-gabon": "Grilled_tilapia.jpg",
  "sauce-arachide-gabon": "Sauce_Arachide_01.jpg",
  "bouillon-de-poisson-gabon": "Native_Fish_stew.jpg",
  "sauce-gombo-gabon": "Sauce_gombo.jpg",
  "brochettes-de-boeuf-gabon": "Brochettes.jpg",
  "banane-pilee-gabon": "Etor.jpg",
  "makayabu-republic-of-the-congo": "Poisson_sale.jpg",
  "ngai-ngai-republic-of-the-congo": "Roselle_leaves.jpg",
  "mbika-republic-of-the-congo": "Foutou_pistache.jpg",
  "fufu-de-manioc-republic-of-the-congo": "Fufu_swallow.jpg",
  "bouillon-de-poisson-republic-of-the-congo": "Sauce_gombo_fish.jpg",
  "poulet-braise-republic-of-the-congo": "Poulet_braise.jpg",
  "ugali-tanzania": "Tanzania_Ugali_Mlenda.jpg",
  "mandazi-tanzania": "Bowl_of_mandazi.jpg",
  "mtori-tanzania": "Mtori.jpg",
  "makande-tanzania": "Cooked_corn_beans.jpg",
  "dagaa-wa-nazi-tanzania": "Ugali_dagaa.JPG",
  "mchicha-wa-nazi-tanzania": "Spinach_coconut_soup.jpg",
  "ndizi-kaanga-tanzania": "Fried_Ripe_Plantain.jpg",
  "supu-ya-nyama-tanzania": "Beef_soup_01.jpg",
  "mukene-uganda": "Omena_dagaa.jpg",
  "kabalagala-uganda": "Banana_Fritters_plate.jpg",
  "ggobe-uganda": "Cowpea_stew.jpg",
  "nswa-uganda": "Ngumbi.jpg",
  "gonja-uganda": "Roasted_Plantain.jpg",
  "chapati-uganda": "Chapati.jpg",
  "mandazi-uganda": "Bowl_of_mandazi.jpg",
};

const REPAIR_HEROES = {
  "rolex-uganda": "Rolex_wrap.jpg",
  "poulet-moambe-congo": "Poulet_moambe.JPG",
  "saka-saka-congo": "Saka-saka_cooked.jpg",
  "queen-cake-uganda": "Queen_cakes.jpg",
  "uji-tanzania": "Uji_wa_Mchele.jpg",
  "malewa-smoked-bamboo-uganda": "Malewa.JPG",
  "luwombo-nsenene-uganda": "Wrapped_luwombo.jpg",
  "luwombo-uganda": "Chicken_Luwombo.jpg",
  "nsenene-uganda": "Nsenene.JPG",
  "bush-meat-stew-gabon": "Okro_bushmeat.jpg",
  "ugandan-milk-liver-uganda": "Beef_liver_phakwe.jpg",
  "flan-de-coco-gabon": "Pudding_coco.jpg",
  "coconut-bean-soup-tanzania": "Maharagwe_nazi.jpg",
};

const SKIP_DRAFTS = [
  "cassava-leaf-stew-central-africa",
  "saka-saka-ya-congo",
  "smoked-fish-saka-saka-congo",
  "fish-curry-east-africa",
  "maharage-ya-nazi-tanzania",
  "pweza-wa-nazi-tanzania",
  "urojo-zanzibar-mix-tanzania",
  "wali-na-maharage-ya-nazi",
  "obushera-uganda",
  "luwombo-steamed-uganda",
  "malewa-uganda",
  "matooke-groundnut-sauce-uganda",
  "ifisashi-peanut-greens-zambia",
  "laoka-madagascar",
  "chere-gambia",
  "dovi-zimbabwe",
];

function candidatePath(file) {
  const exact = resolve(CANDIDATES, file);
  if (existsSync(exact)) return exact;
  const lower = resolve(CANDIDATES, file.toLowerCase());
  if (existsSync(lower)) return lower;
  const upper = resolve(CANDIDATES, file.replace(/\.[^.]+$/, (ext) => ext.toUpperCase()));
  if (existsSync(upper)) return upper;
  return exact;
}

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function publicUrl(slug) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/recipe-images/relevance/${slug}.jpg`;
}

async function uploadHero(slug, filePath) {
  const buf = readFileSync(filePath);
  if (!sniffJpeg(buf)) throw new Error(`${filePath} is not a JPEG`);
  if (buf.length < 20 * 1024) throw new Error(`${filePath} is too small (${buf.length} bytes)`);
  if (dryRun) return publicUrl(slug);
  const path = `recipe-images/relevance/${slug}.jpg`;
  const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "image/jpeg",
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!put.ok) throw new Error(`upload ${slug} -> ${put.status}: ${(await put.text()).slice(0, 200)}`);
  return publicUrl(slug);
}

async function resolveIngredient(client, name, iso) {
  const lookup = INGREDIENT_REMAP[name] || name;
  const r = await client.query(
    `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
    [lookup, iso]
  );
  return {
    lookup,
    id: r.rows[0]?.ingredient_id || null,
    score: r.rows[0]?.score || null,
    via: r.rows[0]?.via || null,
  };
}

const pack = JSON.parse(readFileSync(resolve(root, "data/thin-hub-depth-pack.json"), "utf8"));
if (pack.recipes.length !== 27) {
  throw new Error(`Expected 27 depth recipes, found ${pack.recipes.length}`);
}

const missingHeroFiles = [];
for (const [slug, file] of [...Object.entries(DEPTH_HEROES), ...Object.entries(REPAIR_HEROES)]) {
  const path = candidatePath(file);
  if (!existsSync(path)) missingHeroFiles.push({ slug, file, path });
  else if (statSync(path).size < 20 * 1024) missingHeroFiles.push({ slug, file, reason: "too_small" });
}
for (const rec of pack.recipes) {
  if (!DEPTH_HEROES[rec.slug]) missingHeroFiles.push({ slug: rec.slug, reason: "no_hero_map" });
  if ((rec.ingredients || []).length < 3) missingHeroFiles.push({ slug: rec.slug, reason: "lt3_ingredients" });
}
if (missingHeroFiles.length) {
  console.error(JSON.stringify({ missingHeroFiles }, null, 2));
  process.exit(1);
}

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const report = {
  dryRun,
  startedAt: new Date().toISOString(),
  uploaded: [],
  inserted: [],
  repaired: [],
  skippedExisting: [],
  unresolved: [],
  publishBlocked: [],
  skipDrafts: [],
  errors: [],
};

try {
  const existing = await client.query(
    `SELECT slug, status FROM recipes WHERE slug = ANY($1::text[])`,
    [pack.recipes.map((r) => r.slug)]
  );
  const existingSlugs = new Set(existing.rows.map((r) => r.slug));

  const resolvedBySlug = new Map();
  for (const rec of pack.recipes) {
    const iso = ISO[rec.country];
    const rows = [];
    const seen = new Set();
    for (const ing of rec.ingredients) {
      const resolved = await resolveIngredient(client, ing.name, iso);
      if (!resolved.id) {
        report.unresolved.push({ slug: rec.slug, name: ing.name, lookup: resolved.lookup });
        continue;
      }
      if (seen.has(resolved.id)) continue;
      seen.add(resolved.id);
      rows.push({ ...ing, ...resolved });
    }
    if (rows.length < 3) {
      report.unresolved.push({ slug: rec.slug, reason: "lt3_resolved", count: rows.length });
    }
    resolvedBySlug.set(rec.slug, rows);
  }
  if (report.unresolved.length) {
    throw new Error(`Unresolved ingredients: ${JSON.stringify(report.unresolved)}`);
  }

  const uploadJobs = [
    ...Object.entries(DEPTH_HEROES),
    ...Object.entries(REPAIR_HEROES),
  ];
  const uploadedUrls = new Map();
  for (const [slug, file] of uploadJobs) {
    const url = await uploadHero(slug, candidatePath(file));
    uploadedUrls.set(slug, url);
    report.uploaded.push({ slug, file, url, dryRun });
  }

  if (!dryRun) {
    for (const rec of pack.recipes) {
      if (existingSlugs.has(rec.slug)) {
        report.skippedExisting.push(rec.slug);
        continue;
      }
      const imageUrl = uploadedUrls.get(rec.slug);
      const ingredients = resolvedBySlug.get(rec.slug);
      await client.query("BEGIN");
      try {
        const inserted = await client.query(
          `INSERT INTO recipes (
             name, slug, country, country_id, category, item_type, summary, brief_description,
             history, ingredients, steps, prep_time_minutes, cook_time_minutes, servings,
             difficulty, image_url, is_african, continent, geo_scope, content_rights_status,
             cuisine_type, tags, status, noindex, trust_badge, history_sources
           ) VALUES (
             $1,$2,$3,$4,$5,$6,$7,$8,
             $9,$10::jsonb,$11::jsonb,$12,$13,$14,
             $15,$16,true,'Africa','country','original',
             $17,$18::text[],'draft',false,'community','[]'::jsonb
           )
           RETURNING id, slug`,
          [
            rec.name,
            rec.slug,
            rec.country,
            rec.country_id,
            rec.category,
            rec.item_type || "dish",
            rec.summary,
            rec.summary,
            rec.history,
            JSON.stringify(
              rec.ingredients.map((ing) => ({
                name: ing.name,
                display: ing.display,
                quantity: ing.quantity,
                unit: ing.unit,
                optional: false,
              }))
            ),
            JSON.stringify(rec.steps),
            rec.prep_time_minutes,
            rec.cook_time_minutes,
            rec.servings,
            rec.difficulty,
            imageUrl,
            rec.country,
            [rec.country, rec.category].filter(Boolean),
          ]
        );
        const recipeId = inserted.rows[0].id;
        let sort = 1;
        for (const ing of ingredients) {
          await client.query(
            `INSERT INTO recipe_ingredients (
               recipe_id, ingredient_id, quantity, unit, quantity_numeric, unit_normalized,
               raw_text, display_text, parse_confidence, resolution_status, is_optional,
               sort_order, source, review_status
             ) VALUES (
               $1,$2,$3,$4,$5,$6,
               $7,$8,$9,'resolved',false,
               $10,'t13-parser','approved'
             )`,
            [
              recipeId,
              ing.id,
              String(ing.quantity),
              ing.unit,
              ing.quantity,
              ing.unit,
              ing.display,
              ing.display,
              Number(ing.score) || 1,
              sort++,
            ]
          );
        }
        let stepNo = 1;
        for (const step of rec.steps) {
          const instruction = typeof step === "string" ? step : step.instruction;
          await client.query(
            `INSERT INTO recipe_steps (recipe_id, step_number, instruction)
             VALUES ($1,$2,$3)`,
            [recipeId, step.step || stepNo, instruction]
          );
          stepNo++;
        }
        const ready = await client.query(
          `SELECT blockers FROM recipe_publish_readiness WHERE slug = $1`,
          [rec.slug]
        );
        const blockers = ready.rows[0]?.blockers || [];
        if (blockers.length) {
          await client.query("ROLLBACK");
          report.publishBlocked.push({ slug: rec.slug, blockers });
          continue;
        }
        await client.query(
          `UPDATE recipes
           SET status = 'published', published_at = now(), noindex = false, updated_at = now()
           WHERE id = $1`,
          [recipeId]
        );
        await client.query("COMMIT");
        report.inserted.push({ slug: rec.slug, country: rec.country, imageUrl });
      } catch (err) {
        await client.query("ROLLBACK");
        report.errors.push({ slug: rec.slug, error: String(err.message || err) });
      }
    }

    for (const [slug, file] of Object.entries(REPAIR_HEROES)) {
      const imageUrl = uploadedUrls.get(slug);
      const updated = await client.query(
        `UPDATE recipes
         SET image_url = $2, updated_at = now()
         WHERE slug = $1
         RETURNING slug, image_url`,
        [slug, imageUrl]
      );
      if (!updated.rowCount) report.errors.push({ slug, error: "repair_target_missing" });
      else report.repaired.push({ slug, file, imageUrl });
    }
  } else {
    for (const rec of pack.recipes) {
      report.inserted.push({
        slug: rec.slug,
        country: rec.country,
        existing: existingSlugs.has(rec.slug),
        resolved: resolvedBySlug.get(rec.slug).length,
        image: DEPTH_HEROES[rec.slug],
      });
    }
    report.repaired = Object.entries(REPAIR_HEROES).map(([slug, file]) => ({ slug, file }));
  }

  const skipRows = await client.query(
    `SELECT slug, status, noindex FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
    [SKIP_DRAFTS]
  );
  report.skipDrafts = skipRows.rows;
  const publishedSkip = skipRows.rows.filter((r) => r.status === "published" && r.noindex !== true);
  if (publishedSkip.length) {
    report.errors.push({ error: "skip_drafts_published", slugs: publishedSkip.map((r) => r.slug) });
  }

  const verify = await client.query(
    `SELECT r.slug, r.status, r.image_url, pr.blockers,
            (SELECT count(*)::int FROM recipe_ingredients ri WHERE ri.recipe_id = r.id) AS ri_count
     FROM recipes r
     JOIN recipe_publish_readiness pr ON pr.slug = r.slug
     WHERE r.slug = ANY($1::text[])
     ORDER BY r.slug`,
    [pack.recipes.map((r) => r.slug)]
  );
  report.verifyDepth = verify.rows;
  const census = await client.query(`
    SELECT
      count(*)::int AS inventory,
      count(*) FILTER (WHERE status='published' AND coalesce(noindex,false)=false)::int AS published,
      count(DISTINCT country) FILTER (WHERE status='published' AND coalesce(noindex,false)=false)::int AS countries
    FROM recipes
  `);
  const hubs = await client.query(`
    SELECT country, count(*)::int AS n
    FROM recipes
    WHERE status='published' AND coalesce(noindex,false)=false
      AND country IN ('Gabon','Republic of the Congo','Tanzania','Uganda')
    GROUP BY country
    ORDER BY country
  `);
  report.census = { ...census.rows[0], hubs: hubs.rows };
} finally {
  await client.end();
}

report.finishedAt = new Date().toISOString();
const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, dryRun ? "thin-depth-hero-dry-run.json" : "thin-depth-hero-live.json");
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      wrote: outPath,
      dryRun,
      uploaded: report.uploaded.length,
      inserted: report.inserted.length,
      repaired: report.repaired.length,
      skippedExisting: report.skippedExisting,
      unresolved: report.unresolved,
      publishBlocked: report.publishBlocked,
      errors: report.errors,
      skipStillDraft: report.skipDrafts.filter((r) => r.status !== "published").length,
      verifyPublished: (report.verifyDepth || []).filter((r) => r.status === "published").length,
      verifyBlocked: (report.verifyDepth || []).filter((r) => (r.blockers || []).length),
      census: report.census,
    },
    null,
    2
  )
);
if (report.errors.length || report.publishBlocked.length) process.exit(1);
