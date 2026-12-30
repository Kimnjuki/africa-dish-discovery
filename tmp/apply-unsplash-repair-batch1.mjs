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
  ["fufu-drc", "tmp/repair-candidates/Fufu_swallow.jpg", "existing Commons fufu balls"],
  ["garri-nigeria", "tmp/repair-candidates/Garri_flakes.jpg", "File:Cassava Flakes (garri).jpg"],
  ["kachumbari-yaku-malawi-malawi", "tmp/repair-candidates/Kachumbari.jpg", "File:Kachumbari.jpg"],
  ["nthochi-bread-zimbabwe", "tmp/repair-candidates/Banana_bread_plate.jpg", "File:Banana bread loaf on a plate.jpg"],
  ["zambezi-bream-namibia", "tmp/repair-candidates/Plated_grilled_fish.jpg", "File:Plated grilled fish (cropped).jpg"],
  ["saka-saka-madagascar", "tmp/repair-candidates/Sombe_sauce.jpg", "File:Sombe sauce with meat and ovacado 01.jpg"],
  ["koko-millet-porridge-ghana", "tmp/repair-candidates/Koko_cooked.jpg", "File:Rouy - soungouf millet flour porridge 4. cooked consistency.jpg"],
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const report = [];
for (const [slug, file, source] of repairs) {
  const buf = readFileSync(resolve(file));
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${file} failed jpeg check`);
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
  if (!put.ok) throw new Error(`upload ${slug} -> ${put.status}`);
  const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
  await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
  const head = await fetch(url, { method: "HEAD" });
  report.push({ slug, source, url, http: head.status, type: head.headers.get("content-type") });
}
await c.end();
writeFileSync("output/unsplash-repair-batch1.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
