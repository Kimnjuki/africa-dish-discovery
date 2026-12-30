import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const slug = "ting-south-africa";
const file = "tmp/repair-candidates/Sorghum_and_wheat_porr.jpg";
const buf = readFileSync(file);
if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || buf.length < 20 * 1024) {
  throw new Error("jpeg check failed");
}
const sha = createHash("sha256").update(buf).digest("hex");

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (slug ILIKE '%ting%' OR slug ILIKE '%bogobe%' OR slug ILIKE '%sorghum%' OR slug ILIKE '%porridge%'
       OR name ILIKE '%ting%' OR name ILIKE '%bogobe%' OR name ILIKE '%sorghum%')`
);
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) continue;
    const remote = Buffer.from(await res.arrayBuffer());
    const digest = createHash("sha256").update(remote).digest("hex");
    if (digest === sha && row.slug !== slug) throw new Error(`already used by ${row.slug}`);
  } catch (e) {
    if (String(e).includes("already used")) throw e;
  }
}
const current = await c.query(`SELECT image_url FROM recipes WHERE slug = $1`, [slug]);
const path = `recipe-images/relevance/${slug}.jpg`;
const put = await fetch(`${SUPABASE_URL}/storage/v1/object/recipe-uploads/${path}`, {
  method: "POST",
  headers: {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "image/jpeg",
    "x-upsert": "true",
  },
  body: buf,
});
if (!put.ok) throw new Error(`upload ${put.status}`);
const url = `${SUPABASE_URL}/storage/v1/object/public/recipe-uploads/${path}`;
await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
const head = await fetch(url, { method: "HEAD" });
await c.end();
const out = { slug, previous: current.rows[0].image_url, source: "File:Sorghum and wheat porr.jpg", url, http: head.status, bytes: buf.length };
writeFileSync("output/ting-porridge-apply.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
