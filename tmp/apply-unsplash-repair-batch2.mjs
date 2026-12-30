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
  ["delele-zambia", "tmp/repair-candidates/Okro_soup.jpg", "File:Okro soup.jpg"],
  ["delelele-botswana", "tmp/repair-candidates/Okro_stew_01.jpg", "File:Okro Stew 01.jpg"],
  ["millet-beer-burkina-faso", "tmp/repair-candidates/Pito_calabash.jpg", "File:Pito served in calabash.jpg"],
  ["sambos-madagascar", "tmp/repair-candidates/Samosa_4.jpg", "File:Samosa 4.jpg"],
  ["hoenderpastei-south-africa", "tmp/repair-candidates/Chicken_Pie.jpg", "File:Chicken Pie.JPG"],
  ["caril-de-mandioca-mozambique", "tmp/repair-candidates/Cassava_boiled_coconut.jpg", "File:Cassava boiled in coconut.jpg"],
  ["moambe-chicken-drc", "tmp/repair-candidates/Chicken_moambe_fries.jpg", "File:Chicken moambe with French fries (14792587921).jpg"],
  ["frikkadel-south-africa", "tmp/repair-candidates/Kotlety_mielone.jpg", "File:2023 Kotlety mielone.jpg"],
  ["doce-de-ginguba-angola", "tmp/repair-candidates/Peanut_brittle_baguio.jpg", "File:Candy Food Baguio's Peanut brittle 8.JPG"],
  ["likahare-lesotho", "tmp/repair-candidates/Offals_pepper_soup.jpg", "File:Offals pepper soup.jpg"],
  ["arroz-com-feijão-de-oleo-de-palma-angola", "tmp/repair-candidates/Rice_stew_beans.jpg", "File:Rice and stew and beans.jpg"],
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
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${file} failed jpeg check ${buf.length}`);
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
  report.push({ slug, source, url, http: head.status, type: head.headers.get("content-type"), bytes: buf.length });
}
await c.end();
writeFileSync("output/unsplash-repair-batch2.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
