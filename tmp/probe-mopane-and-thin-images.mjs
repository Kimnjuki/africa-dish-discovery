import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const mopane = await c.query(`
  SELECT r.slug, r.name, r.country, r.status, r.noindex, r.summary, r.image_url,
         r.content_rights_status, r.servings, r.prep_time_minutes, r.cook_time_minutes,
         jsonb_array_length(coalesce(r.ingredients,'[]'::jsonb)) AS ing_json,
         jsonb_array_length(coalesce(r.steps,'[]'::jsonb)) AS steps_json,
         pr.blockers,
         (SELECT count(*)::int FROM recipe_ingredients ri WHERE ri.recipe_id=r.id) AS ri,
         (SELECT count(*)::int FROM recipe_steps s WHERE s.recipe_id=r.id) AS steps
  FROM recipes r
  LEFT JOIN recipe_publish_readiness pr ON pr.slug=r.slug
  WHERE r.slug ILIKE '%mopane%' OR r.slug ILIKE '%madora%'
     OR r.name ILIKE '%mopane%' OR r.name ILIKE '%madora%'
     OR r.slug = 'mopane-worms-zimbabwe'
  ORDER BY r.country, r.slug
`);

const zim = await c.query(`
  SELECT slug, name, status, noindex, summary
  FROM recipes
  WHERE country='Zimbabwe' AND status='published' AND coalesce(noindex,false)=false
  ORDER BY name
`);

const thinImages = await c.query(`
  SELECT slug, name, country, image_url
  FROM recipes
  WHERE status='published' AND coalesce(noindex,false)=false
    AND country = ANY($1::text[])
    AND (
      image_url ILIKE '%unsplash%'
      OR image_url ILIKE '%gstatic%'
      OR image_url ILIKE '%pinimg%'
      OR image_url ILIKE '%tasteatlas%'
    )
  ORDER BY country, slug
`, [["Gabon", "Republic of the Congo", "Tanzania", "Uganda"]]);

mkdirSync("tmp/thin-remaining-heroes", { recursive: true });
const downloads = [];
for (const row of thinImages.rows) {
  try {
    const res = await fetch(row.image_url, { redirect: "follow" });
    const buf = Buffer.from(await res.arrayBuffer());
    const file = resolve("tmp/thin-remaining-heroes", `${row.slug}.jpg`);
    writeFileSync(file, buf);
    downloads.push({ slug: row.slug, status: res.status, bytes: buf.length, file });
  } catch (err) {
    downloads.push({ slug: row.slug, error: String(err) });
  }
}

const out = { mopane: mopane.rows, zimbabwePublished: zim.rows, thinWeakImages: thinImages.rows, downloads };
writeFileSync("output/mopane-and-thin-images.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  mopane: mopane.rows.map((r) => ({ slug: r.slug, name: r.name, country: r.country, status: r.status, blockers: r.blockers, ri: r.ri, steps: r.steps })),
  zimbabweCount: zim.rows.length,
  thinWeak: thinImages.rows,
  downloads,
}, null, 2));
await c.end();
