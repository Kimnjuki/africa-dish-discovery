import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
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
const BUCKET = "recipe-uploads";

const repairs = [
  ["hertzoggie-south-africa", "tmp/repair-candidates/Hertzoggies.jpg", "File:Hertzoggies.jpg"],
  ["ravitoto-mitsivalana-madagascar", "tmp/repair-candidates/Ravitoto.jpg", "File:Ravitoto.jpg"],
  ["sosaties-south-africa", "tmp/repair-candidates/Sosaties_braai.jpg", "File:Sosaties braai.jpg"],
  ["mahindi-choma-kenya", "tmp/repair-candidates/Grilled_mealie_cobs.jpg", "File:A line of grilled mealie meal cob on display on braiistand.jpg"],
  ["kapenta-nemuriwo-zimbabwe", "tmp/repair-candidates/Kapenta.jpg", "File:Kapenta.jpg"],
  ["koliko-c-te-d-ivoire", "tmp/repair-candidates/Koliko.jpg", "File:Koliko.jpg"],
  ["gateau-piment-mauritius", "tmp/repair-candidates/Gato_piment.jpg", "File:Mauritian Gato piment.jpg"],
  ["bouyon-bred-seychelles", "tmp/repair-candidates/Spinach_soup.jpg", "File:Spinach soup.jpg"],
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}
function sha(buf) {
  return createHash("sha256").update(buf).digest("hex");
}
function safeSlug(slug) {
  return String(slug || "recipe")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug = ANY($1::text[])
       OR slug ILIKE '%hertzog%' OR slug ILIKE '%ravitoto%' OR slug ILIKE '%sosatie%'
       OR slug ILIKE '%mahindi%' OR slug ILIKE '%maize%' OR slug ILIKE '%kapenta%'
       OR slug ILIKE '%koliko%' OR slug ILIKE '%yam%' OR slug ILIKE '%gato%'
       OR slug ILIKE '%gateau%' OR slug ILIKE '%piment%' OR slug ILIKE '%bred%'
       OR slug ILIKE '%spinach%' OR slug ILIKE '%greens%'
     )`,
  [repairs.map((r) => r[0])]
);
const relatedHashes = new Map();
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    relatedHashes.set(sha(buf), row.slug);
  } catch {
    /* ignore fetch failures for remote heroes */
  }
}

const report = [];
for (const [slug, file, source] of repairs) {
  const buf = readFileSync(resolve(file));
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${file} failed jpeg check ${buf.length}`);
  const digest = sha(buf);
  if (relatedHashes.has(digest) && relatedHashes.get(digest) !== slug) {
    throw new Error(`${file} already used by ${relatedHashes.get(digest)}`);
  }
  const current = await c.query(
    `SELECT slug, image_url FROM recipes WHERE slug = $1 AND status = 'published' AND COALESCE(noindex, false) = false`,
    [slug]
  );
  if (!current.rows[0]) throw new Error(`missing published recipe ${slug}`);
  const path = `recipe-images/relevance/${safeSlug(slug)}.jpg`;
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
  if (!put.ok) throw new Error(`upload ${slug} -> ${put.status} ${(await put.text()).slice(0, 180)}`);
  const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
  const reused = await c.query(
    `SELECT slug FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND slug <> $1 AND image_url = $2`,
    [slug, url]
  );
  if (reused.rows.length) throw new Error(`${url} already assigned to ${reused.rows.map((r) => r.slug).join(",")}`);
  await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
  const head = await fetch(url, { method: "HEAD" });
  if (head.status !== 200) throw new Error(`HEAD ${slug} -> ${head.status}`);
  const verify = await c.query(`SELECT image_url FROM recipes WHERE slug = $1`, [slug]);
  relatedHashes.set(digest, slug);
  report.push({
    slug,
    previous: current.rows[0].image_url,
    source,
    url,
    http: head.status,
    type: head.headers.get("content-type"),
    bytes: buf.length,
    db: verify.rows[0]?.image_url,
  });
}
await c.end();
writeFileSync("output/unsplash-repair-batch8-apply.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
