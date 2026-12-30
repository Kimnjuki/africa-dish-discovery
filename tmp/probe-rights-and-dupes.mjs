import { readFileSync, writeFileSync } from "node:fs";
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

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const rights = await client.query(`
  SELECT e.enumlabel
  FROM pg_type t
  JOIN pg_enum e ON e.enumtypid = t.oid
  WHERE t.typname = 'content_rights_status'
  ORDER BY e.enumsortorder
`);
const defaults = await client.query(`
  SELECT column_name, column_default, is_nullable
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
    AND column_name IN ('content_rights_status','status','noindex','geo_scope','is_african','continent','country_id')
`);
const sample = await client.query(`
  SELECT slug, status, content_rights_status, geo_scope, country_id IS NOT NULL AS has_country
  FROM recipes
  WHERE slug IN ('nyembwe-chicken-gabon','ugali-kenya','posho-uganda','mahamri-kenya','ifisashi-zambia','pepesoup-carne-eq-guinea','ndole-cameroon','matata-mozambique','chereh-gambia','chimodzi-zimbabwe','tibs-sizzling-ethiopian','to-burkina-faso','koki-black-eyed-pea-pudding-cameroon','ladob-seychelles','ntedza-ndi-khwanya-malawi')
`);
const publishedNeedles = await client.query(`
  SELECT slug, name, country, status, noindex
  FROM recipes
  WHERE status='published' AND coalesce(noindex,false)=false
    AND (
      name ILIKE '%ifisashi%' OR name ILIKE '%pepesoup%' OR name ILIKE '%pepe soup%' OR name ILIKE '%ndolé%' OR name ILIKE '%ndole%'
      OR name ILIKE '%bitterleaf%' OR name ILIKE '%koki%' OR name ILIKE '%chere%' OR name ILIKE '%chimod%'
      OR name ILIKE '%matapa%' OR name ILIKE '%matata%' OR name ILIKE '%ladob%' OR name ILIKE '%tibs%'
      OR name ILIKE '%khwanya%' OR name ILIKE '%masa%' OR name ILIKE '%moi%moi%' OR name ILIKE '%moin%'
      OR slug ILIKE '%ifisashi%' OR slug ILIKE '%pepe%' OR slug ILIKE '%ndole%' OR slug ILIKE '%koki%'
      OR slug ILIKE '%chere%' OR slug ILIKE '%chimod%' OR slug ILIKE '%matata%' OR slug ILIKE '%matapa%'
      OR slug ILIKE '%ladob%' OR slug ILIKE '%tibs%' OR slug ILIKE '%khwanya%'
    )
  ORDER BY country, slug
`);
await client.end();

const out = {
  rights: rights.rows,
  defaults: defaults.rows,
  sample: sample.rows,
  publishedNeedles: publishedNeedles.rows,
};
writeFileSync("output/rights-and-dupe-probe.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
