import { readFileSync, writeFileSync } from "node:fs";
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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = "recipe-uploads";

const repairs = [
  ["sambusa", "tmp/repair-candidates/Samosas_plate2.jpg", "File:Samosas.jpg"],
  ["sambusa-so", "tmp/repair-candidates/Ethiopian_Sambusa.jpg", "File:Ethiopian Sambusa.jpg"],
  ["koko-porridge-nigeria-nigeria", "tmp/repair-candidates/Akamu.jpg", "File:Akamu.jpg"],
  ["ogi-akamu-nigeria", "tmp/repair-candidates/Akamu_akara.jpg", "File:Akamu and Akara 01.jpg"],
  ["koba-akondro-madagascar", "tmp/repair-candidates/Koba_cuit.jpg", "File:Koba cuit.jpg"],
  ["mtsolola-mwana-comoros", "tmp/repair-candidates/Coconut_rice_fish.jpg", "File:Coconut rice with boiled fish.jpg"],
  ["ngoana-lesotho", "tmp/repair-candidates/B12_13_Sorghum_and_wheat_porr_jpg.jpg", "File:Sorghum and wheat porr.jpg"],
  ["oha-soup-nigeria", "tmp/repair-candidates/OhaSoup.jpg", "File:OhaSoup.jpg"],
  ["banga-soup-nigeria", "tmp/repair-candidates/Banga_clay.jpg", "File:Eba served with Fresh fish banga soup in a clay pot.jpg"],
  ["banga-soup-ng", "tmp/repair-candidates/Banga_Soup.jpg", "File:Banga Soup.jpg"],
  ["sorghum-porridge-burkina-faso", "tmp/repair-candidates/B12_12_Sorghum_Porridge_37080709883_jpg.jpg", "File:Sorghum Porridge (37080709883).jpg"],
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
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
const report = [];
for (const [slug, file, source] of repairs) {
  const buf = readFileSync(resolve(file));
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${file} failed jpeg check ${buf.length}`);
  const current = await c.query(
    `SELECT slug, image_url FROM recipes WHERE slug = $1 AND status = 'published' AND COALESCE(noindex, false) = false`,
    [slug]
  );
  if (!current.rows[0]) throw new Error(`missing published recipe ${slug}`);
  const clash = await c.query(
    `SELECT slug FROM recipes
     WHERE status = 'published' AND COALESCE(noindex, false) = false
       AND slug <> $1
       AND (
         image_url ILIKE $2
         OR image_url ILIKE $3
       )`,
    [slug, `%${source.replace(/^File:/, "").replace(/ /g, "_")}%`, `%${source.replace(/^File:/, "")}%`]
  );
  if (clash.rows.length) throw new Error(`${source} already used by ${clash.rows.map((r) => r.slug).join(",")}`);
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
writeFileSync("output/unsplash-repair-batch4-apply.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
