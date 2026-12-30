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

const slugs = [
  "catatos-angola",
  "gafanhotos-de-palmeira-angola",
  "pir-o-cape-verde",
  "bouillie-chad",
  "mataba-comoros",
  "shiro-eritrean-chickpea",
  "fakoye-mali",
  "mbesses",
  "xima-mozambique",
  "dambou-niger",
  "tuwo-masara-nigeria",
  "kari-zourit-seychelles",
  "pickled-fish-south-africa",
  "umm-ali-sudani-sudan",
];

function sniffJpeg(buf) {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}
function publicUrl(slug) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/recipe-images/relevance/${slug}.jpg`;
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const report = [];
for (const slug of slugs) {
  const buf = readFileSync(resolve("tmp/fragile-heroes", `${slug}.jpg`));
  if (!sniffJpeg(buf) || buf.length < 20 * 1024) throw new Error(`${slug} failed jpeg check (${buf.length})`);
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
  const url = publicUrl(slug);
  await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
  const head = await fetch(url, { method: "HEAD" });
  report.push({ slug, url, http: head.status, type: head.headers.get("content-type"), bytes: buf.length });
}
await c.end();
writeFileSync("output/matching-fragile-rehosts.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
