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
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
const slug = "calulu-de-peixe-santomense-sao-tome-and-principe";
const buf = readFileSync("tmp/repair-candidates/Calulu_carne_seca_plate.jpg");
if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || buf.length < 20 * 1024) {
  throw new Error("jpeg check failed");
}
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
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
await c.query(`UPDATE recipes SET image_url = $1, updated_at = now() WHERE slug = $2`, [url, slug]);
await c.end();
const head = await fetch(url, { method: "HEAD" });
const out = { slug, source: "File:Calulu de carne seca.JPG (plate crop)", url, http: head.status, bytes: buf.length, length: head.headers.get("content-length") };
writeFileSync("output/calulu-plate-apply.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
