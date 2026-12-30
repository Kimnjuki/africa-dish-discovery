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
const slug = "wali-wa-nazi-tanzania";
const file = "tmp/repair-candidates/Nasi_uduk.jpg";
const buf = readFileSync(resolve(file));
if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || buf.length < 20 * 1024) {
  throw new Error("nasi uduk failed jpeg check");
}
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
if (!put.ok) throw new Error(`upload -> ${put.status}`);
const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
await c.end();
const head = await fetch(url, { method: "HEAD" });
const report = { slug, source: "File:Nasi uduk.jpg", url, http: head.status, type: head.headers.get("content-type") };
writeFileSync("output/wali-coconut-rice-repair.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
