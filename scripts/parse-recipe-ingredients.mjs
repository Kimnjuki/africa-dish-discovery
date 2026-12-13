/**
 * T13 batch parser: recipes.ingredients JSON → recipe_ingredients + parse queue.
 *
 * Uses an in-memory exact alias/name map for speed; falls back to
 * resolve_ingredient() only when exact match misses.
 *
 * Usage:
 *   node --experimental-strip-types scripts/parse-recipe-ingredients.mjs
 *   node --experimental-strip-types scripts/parse-recipe-ingredients.mjs --limit=100
 *   node --experimental-strip-types scripts/parse-recipe-ingredients.mjs --dry-run
 *   node --experimental-strip-types scripts/parse-recipe-ingredients.mjs --published-only
 */
import { createWriteStream, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { parseIngredientLine } from "../src/lib/ingredient-parser.ts";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const publishedOnly = args.has("--published-only");
const exactOnly = args.has("--exact-only") || !args.has("--fuzzy");
const limitArg = [...args].find((a) => a.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : null;

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [
        l.slice(0, i).trim(),
        l.slice(i + 1).trim().replace(/^["']|["']$/g, ""),
      ];
    })
);

function slugify(name) {
  return (
    String(name || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "ingredient"
  );
}

function normClient(s) {
  return String(s || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[''`´]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

await client.query(
  readFileSync(
    resolve("supabase/migrations/20261213061000_t13_optimize_resolve_ingredient.sql"),
    "utf8"
  )
);
console.log("resolve_ingredient optimized");

mkdirSync(resolve("backups"), { recursive: true });
const reportPath = resolve(
  "backups",
  `t13-unresolved-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`
);
const report = createWriteStream(reportPath, { encoding: "utf8" });
report.write("recipe_id,slug,line_no,raw_text,parsed_name,top_score,action\n");

// In-memory exact map
const exact = new Map(); // norm -> { id, score, via }
{
  const { rows: ings } = await client.query(
    `SELECT id, name, canonical_name, slug FROM ingredients`
  );
  for (const i of ings) {
    for (const key of [i.name, i.canonical_name, i.slug]) {
      const n = normClient(key);
      if (n && !exact.has(n)) exact.set(n, { id: i.id, score: 0.98, via: "name_exact" });
    }
  }
  const { rows: aliases } = await client.query(
    `SELECT ingredient_id, alias, alias_normalized
     FROM ingredient_aliases
     WHERE review_status = 'approved'`
  );
  for (const a of aliases) {
    const n = normClient(a.alias_normalized || a.alias);
    if (n && !exact.has(n)) exact.set(n, { id: a.ingredient_id, score: 1, via: "alias_exact" });
  }
  console.log(`exact map size: ${exact.size}`);
}

const recipeSql = `
  SELECT r.id, r.slug, r.status::text, r.ingredients, r.country,
         c.iso2 AS country_iso2,
         (SELECT count(*)::int FROM recipe_ingredients ri WHERE ri.recipe_id = r.id) AS ri_count,
         CASE
           WHEN r.ingredients IS NOT NULL AND jsonb_typeof(r.ingredients)='array'
           THEN jsonb_array_length(r.ingredients) ELSE 0
         END AS json_count
  FROM recipes r
  LEFT JOIN countries c ON c.id = r.country_id
  WHERE r.ingredients IS NOT NULL
    AND jsonb_typeof(r.ingredients) = 'array'
    AND jsonb_array_length(r.ingredients) > 0
    AND (
      (SELECT count(*) FROM recipe_ingredients ri WHERE ri.recipe_id = r.id)
        < jsonb_array_length(r.ingredients)
      OR (SELECT count(*) FROM recipe_ingredients ri WHERE ri.recipe_id = r.id) < 3
    )
    ${publishedOnly ? "AND r.status = 'published'" : ""}
  ORDER BY r.status = 'published' DESC, r.slug
  ${limit ? `LIMIT ${Number(limit)}` : ""}
`;

const { rows: recipes } = await client.query(recipeSql);
console.log(
  `recipes to process: ${recipes.length}${dryRun ? " (dry-run)" : ""}${
    publishedOnly ? " (published-only)" : ""
  }${exactOnly ? " (exact-only)" : " (fuzzy)"}`
);

let inserted = 0;
let queued = 0;
let proposed = 0;
let skipped = 0;
let fuzzyCalls = 0;
const touched = new Set();

async function resolveName(name, countryIso2) {
  const n = normClient(name);
  const hit = exact.get(n);
  if (hit) return [{ ingredient_id: hit.id, score: hit.score, via: hit.via }];

  // light synonym / plural retries
  if (n.endsWith("s") && n.length > 4) {
    const singular = exact.get(n.slice(0, -1));
    if (singular)
      return [{ ingredient_id: singular.id, score: 0.96, via: "plural_strip" }];
  }

  if (exactOnly) return [];

  fuzzyCalls++;
  const { rows } = await client.query(
    `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2)`,
    [name, countryIso2 || null]
  );
  return rows;
}

async function ensureProposedIngredient(name) {
  const slugBase = slugify(name);
  let slug = slugBase;
  let n = 1;
  while (true) {
    const existing = await client.query(
      `SELECT id FROM ingredients
       WHERE slug = $1 OR public.norm_text(name) = public.norm_text($2)
       LIMIT 1`,
      [slug, name]
    );
    if (existing.rows[0]) {
      exact.set(normClient(name), {
        id: existing.rows[0].id,
        score: 0.5,
        via: "proposed_existing",
      });
      return existing.rows[0].id;
    }
    try {
      const ins = await client.query(
        `INSERT INTO ingredients (name, slug, canonical_name, review_status, source)
         VALUES ($1, $2, $1, 'proposed', 't13-parser')
         RETURNING id`,
        [name, slug]
      );
      proposed++;
      exact.set(normClient(name), {
        id: ins.rows[0].id,
        score: 0.5,
        via: "proposed_new",
      });
      return ins.rows[0].id;
    } catch (e) {
      if (e.code === "23505") {
        slug = `${slugBase}-${++n}`;
        continue;
      }
      throw e;
    }
  }
}

async function enqueue(recipe, lineNo, parsed, candidates, action, topScore) {
  report.write(
    [
      recipe.id,
      JSON.stringify(recipe.slug),
      lineNo,
      JSON.stringify(parsed.raw_text),
      JSON.stringify(parsed.name),
      Number(topScore || 0).toFixed(3),
      action,
    ].join(",") + "\n"
  );
  if (!dryRun) {
    await client.query(
      `INSERT INTO recipe_ingredient_parse_queue (
         recipe_id, line_no, raw_text, parsed, candidate_ingredient_ids, status
       ) VALUES ($1,$2,$3,$4::jsonb,$5::uuid[],'pending')
       ON CONFLICT (recipe_id, line_no) DO UPDATE SET
         raw_text = excluded.raw_text,
         parsed = excluded.parsed,
         candidate_ingredient_ids = excluded.candidate_ingredient_ids,
         status = 'pending'`,
      [
        recipe.id,
        lineNo,
        parsed.raw_text,
        JSON.stringify(parsed),
        candidates,
      ]
    );
  }
  queued++;
  touched.add(recipe.id);
}

if (!dryRun) {
  await client.query("begin");
  await client.query(`select set_config('app.bulk_import', 'on', true)`);
}

const t0 = Date.now();
try {
  let processed = 0;
  for (const recipe of recipes) {
    const lines = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    const { rows: existing } = await client.query(
      `SELECT sort_order, raw_text, display_text, ingredient_id
       FROM recipe_ingredients WHERE recipe_id = $1`,
      [recipe.id]
    );
    const existingKeys = new Set(
      existing.map((r) =>
        String(r.raw_text || r.display_text || "")
          .toLowerCase()
          .trim()
      )
    );
    const existingIngredientIds = new Set(
      existing.map((r) => r.ingredient_id).filter(Boolean)
    );
    const usedOrders = new Set(
      existing.map((r) => r.sort_order).filter((x) => x != null)
    );

    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      const parsed = parseIngredientLine(lines[i]);
      if (!parsed) {
        skipped++;
        continue;
      }

      const key = parsed.raw_text.toLowerCase().trim();
      if (existingKeys.has(key)) {
        skipped++;
        continue;
      }

      const matches = await resolveName(parsed.name, recipe.country_iso2);
      const top = matches[0] || null;
      const topScore = top ? Number(top.score) : 0;
      const candidates = matches.map((m) => m.ingredient_id);

      let sortOrder = lineNo;
      while (usedOrders.has(sortOrder)) sortOrder += 1;
      usedOrders.add(sortOrder);

      if (topScore >= 0.92 && top) {
        if (existingIngredientIds.has(top.ingredient_id)) {
          await enqueue(
            recipe,
            lineNo,
            { ...parsed, reason: "duplicate_ingredient_id" },
            candidates,
            "dup-ingredient-queue",
            topScore
          );
          continue;
        }
        if (!dryRun) {
          await client.query(
            `INSERT INTO recipe_ingredients (
               recipe_id, ingredient_id, quantity, unit,
               quantity_numeric, quantity_max, unit_normalized, raw_text,
               parse_confidence, resolution_status, display_text,
               preparation_note, is_optional, group_label, sort_order, source, review_status
             ) VALUES (
               $1,$2,$3,$4,$5,$6,$7,$8,$9,
               CASE WHEN $10::text = 'needs_review' THEN 'needs_review' ELSE 'resolved' END,
               $11,$12,$13,$14,$15,'t13-parser','approved'
             )`,
            [
              recipe.id,
              top.ingredient_id,
              parsed.quantity_numeric != null
                ? String(parsed.quantity_numeric)
                : null,
              parsed.unit_normalized,
              parsed.quantity_numeric,
              parsed.quantity_max,
              parsed.unit_normalized,
              parsed.raw_text,
              Math.max(parsed.parse_confidence, topScore),
              parsed.resolution_status,
              parsed.raw_text,
              [
                parsed.preparation_note,
                parsed.alternatives.length
                  ? `alt: ${parsed.alternatives.join(" / ")}`
                  : null,
              ]
                .filter(Boolean)
                .join("; ") || null,
              parsed.is_optional,
              parsed.group_label,
              sortOrder,
            ]
          );
        }
        inserted++;
        existingIngredientIds.add(top.ingredient_id);
        touched.add(recipe.id);
        existingKeys.add(key);
        continue;
      }

      if (topScore < 0.6) {
        if (!dryRun) await ensureProposedIngredient(parsed.name);
        await enqueue(recipe, lineNo, parsed, candidates, "propose+queue", topScore);
      } else {
        await enqueue(recipe, lineNo, parsed, candidates, "queue", topScore);
      }
    }

    processed++;
    if (processed % 25 === 0) {
      console.log(
        `… ${processed}/${recipes.length} recipes, inserted=${inserted}, queued=${queued}, fuzzy=${fuzzyCalls}, ${Date.now() - t0}ms`
      );
    }
  }

  if (!dryRun) {
    let n = 0;
    for (const id of touched) {
      await client.query(
        `SELECT public.rebuild_recipe_ingredients_snapshot($1::uuid)`,
        [id]
      );
      n++;
      if (n % 50 === 0) console.log(`… rebuilt snapshots ${n}/${touched.size}`);
    }
    await client.query("commit");
  }
} catch (e) {
  if (!dryRun) await client.query("rollback");
  console.error(e);
  report.end();
  await client.end();
  process.exit(1);
}

report.end();
await client.end();

console.log(
  JSON.stringify(
    {
      recipes: recipes.length,
      inserted,
      queued,
      proposed,
      skipped,
      fuzzyCalls,
      touched: touched.size,
      ms: Date.now() - t0,
      report: reportPath,
      dryRun,
    },
    null,
    2
  )
);
