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
  {
    slug: "bananes-au-four-gabon",
    file: "tmp/repair-candidates/Roasted_plantain_adabraka.jpg",
    source: "File:Roasted Plantain in Adabraka, suburb in Accra.jpg",
  },
  {
    slug: "fumbwa-gabonese-gabon",
    file: "tmp/repair-candidates/Fumbwa.jpg",
    source: "File:Fumbwa.jpg",
  },
  {
    slug: "liboke-ya-malangwa-republic-of-the-congo",
    file: "tmp/repair-candidates/Liboke_entrouvert.jpg",
    source: "File:Liboke entrouvert 03.JPG",
  },
  {
    slug: "mkate-mayai",
    file: "tmp/repair-candidates/Bread_Omelette_Sandwich.jpg",
    source: "File:Bread Omelette Sandwich.jpg",
  },
  {
    slug: "wali-wa-nazi-tanzania",
    file: "tmp/repair-candidates/Special_Coconut_Rice.jpg",
    source: "File:Special Coconut Rice.jpg",
  },
  {
    slug: "zanzibar-pizza-tanzania",
    file: "tmp/repair-candidates/Zanzibar_pizza_flickr.jpg",
    source: "Flickr CC-BY: Zanzibar pizza street preparation",
  },
  {
    slug: "cassava-groundnut-uganda",
    file: "tmp/repair-candidates/Traditional_Boiled_Cassava.jpg",
    source: "File:Traditional Boiled Cassava.jpg",
  },
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}
function publicUrl(slug) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/recipe-images/relevance/${slug}.jpg`;
}

async function uploadHero(slug, filePath) {
  const buf = readFileSync(resolve(filePath));
  if (!sniffJpeg(buf)) throw new Error(`${filePath} is not a JPEG`);
  if (buf.length < 20 * 1024) throw new Error(`${filePath} is too small (${buf.length} bytes)`);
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

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const report = [];
for (const row of repairs) {
  const url = await uploadHero(row.slug, row.file);
  const upd = await c.query(
    `UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2 RETURNING slug, image_url`,
    [url, row.slug]
  );
  const head = await fetch(url, { method: "HEAD" });
  report.push({
    slug: row.slug,
    source: row.source,
    image_url: upd.rows[0]?.image_url || null,
    http: head.status,
    type: head.headers.get("content-type"),
  });
}

await c.end();
writeFileSync("output/remaining-thin-hero-repairs.json", JSON.stringify({ repaired: report }, null, 2));
console.log(JSON.stringify({ repaired: report.length, report }, null, 2));
