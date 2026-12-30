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
  ["koliko", "tmp/repair-candidates/Koliko.jpg"],
  ["gato", "tmp/repair-candidates/Gato_piment.jpg"],
  ["dundu", "tmp/repair-candidates/Fried_Yam_Dundu.jpg"],
];
const local = candidates.map(([id, file]) => {
  const buf = readFileSync(file);
  return { id, file, bytes: buf.length, jpeg: buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff, sha256: sha(buf) };
});
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (slug ILIKE '%koliko%' OR slug ILIKE '%yam%' OR slug ILIKE '%dundu%' OR slug ILIKE '%gato%'
       OR slug ILIKE '%gateau%' OR slug ILIKE '%piment%' OR name ILIKE '%yam%' OR name ILIKE '%gato%'
       OR name ILIKE '%gateau piment%' OR name ILIKE '%koliko%')
   ORDER BY slug`
);
const liveHashes = new Map();
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    liveHashes.set(sha(buf), row.slug);
  } catch {
    /* ignore */
  }
}
await c.end();
const collisions = local.filter((cand) => liveHashes.has(cand.sha256)).map((cand) => ({ ...cand, usedBy: liveHashes.get(cand.sha256) }));
writeFileSync("output/koliko-gato-hash-check.json", JSON.stringify({ local, related: related.rows, collisions }, null, 2));
console.log(JSON.stringify({ local, related: related.rows.map((r) => r.slug), collisions }, null, 2));
