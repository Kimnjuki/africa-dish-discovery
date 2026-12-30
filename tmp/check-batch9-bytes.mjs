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
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const candidates = [
  ["calulu", "tmp/repair-candidates/Calulu_carne_seca.jpg"],
  ["mogodu", "tmp/repair-candidates/Mogodu.jpg"],
  ["ting", "tmp/repair-candidates/Bogobe_ting.jpg"],
  ["braai", "tmp/repair-candidates/Braai.jpg"],
];
const local = candidates.map(([id, file]) => {
  const buf = readFileSync(file);
  return { id, file, bytes: buf.length, jpeg: buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff, sha256: sha(buf) };
});
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status='published' AND COALESCE(noindex,false)=false
     AND (slug ILIKE '%calulu%' OR slug ILIKE '%mogodu%' OR slug ILIKE '%tripe%' OR slug ILIKE '%ting%'
       OR slug ILIKE '%bogobe%' OR slug ILIKE '%braai%' OR slug ILIKE '%boerewors%'
       OR name ILIKE '%calulu%' OR name ILIKE '%mogodu%' OR name ILIKE '%ting%' OR name ILIKE '%braai%')
   ORDER BY slug`
);
const liveHashes = new Map();
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) continue;
    liveHashes.set(sha(Buffer.from(await res.arrayBuffer())), row.slug);
  } catch {
    /* ignore */
  }
}
await c.end();
const collisions = local.filter((cnd) => liveHashes.has(cnd.sha256)).map((cnd) => ({ ...cnd, usedBy: liveHashes.get(cnd.sha256) }));
writeFileSync("output/batch9-hash-check.json", JSON.stringify({ local, related: related.rows.map((r) => r.slug), collisions }, null, 2));
console.log(JSON.stringify({ local, related: related.rows.map((r) => r.slug), collisions }, null, 2));
