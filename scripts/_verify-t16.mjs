import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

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

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const cons = await c.query(`
  SELECT conname FROM pg_constraint
  WHERE conname IN (
    'favorites_user_recipe_collection_uq',
    'recipe_reviews_recipe_user_uq',
    'ingredient_availability_uq',
    'user_badges_uq',
    'meal_plans_user_fk',
    'saved_items_user_fk',
    'planned_meals_slot_uq',
    'user_passport_stamps_uq',
    'recipe_similarity_uq'
  )
  ORDER BY 1
`);

const ratings = await c.query(`
  SELECT count(*) FILTER (WHERE rating_count > 0)::int AS with_ratings,
         count(*) FILTER (WHERE avg_rating IS NOT NULL)::int AS with_avg,
         (SELECT count(*)::int FROM recipe_reviews WHERE coalesce(moderation_status,'approved')='approved') AS approved_reviews
  FROM recipes
`);

const sample = await c.query(`
  SELECT slug, avg_rating, rating_count
  FROM recipes
  WHERE rating_count > 0
  ORDER BY rating_count DESC
  LIMIT 8
`);

const backups = await c.query(`
  SELECT relname, n_live_tup::int AS approx_rows
  FROM pg_stat_user_tables
  WHERE relname LIKE '_t16_%'
  ORDER BY 1
`);

console.log(JSON.stringify({ constraints: cons.rows.map(r=>r.conname), ratings: ratings.rows[0], sample: sample.rows, backups: backups.rows }, null, 2));
await c.end();
