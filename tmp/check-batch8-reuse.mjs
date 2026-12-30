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

const candidates = [
  ["hertzoggie", "tmp/repair-candidates/Hertzoggies.jpg"],
  ["ravitoto", "tmp/repair-candidates/Ravitoto.jpg"],
  ["sosaties", "tmp/repair-candidates/Sosaties.jpg"],
  ["kapenta", "tmp/repair-candidates/Kapenta.jpg"],
  ["calulu", "tmp/repair-candidates/Calulu.jpg"],
  ["palm-nut", "tmp/repair-candidates/Palm_nut_soup.jpg"],
  ["banga", "tmp/repair-candidates/B18_20_Banga_Soup.jpg"],
];

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const local = candidates.map(([id, file]) => {
  const buf = readFileSync(file);
  return { id, file, bytes: buf.length, sha256: sha(buf) };
});

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const related = await c.query(
  `SELECT slug, name, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug ILIKE '%hertzog%' OR slug ILIKE '%ravitoto%' OR slug ILIKE '%sosatie%'
       OR slug ILIKE '%kapenta%' OR slug ILIKE '%calulu%' OR slug ILIKE '%banga%'
       OR slug ILIKE '%palm%' OR name ILIKE '%hertzog%' OR name ILIKE '%ravitoto%'
       OR name ILIKE '%sosatie%' OR name ILIKE '%kapenta%' OR name ILIKE '%calulu%'
       OR name ILIKE '%banga%' OR name ILIKE '%palm nut%'
     )
   ORDER BY slug`
);
const live = [];
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) {
      live.push({ slug: row.slug, http: res.status });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    live.push({ slug: row.slug, name: row.name, sha256: sha(buf), bytes: buf.length, image_url: row.image_url });
  } catch (e) {
    live.push({ slug: row.slug, error: String(e) });
  }
}
await c.end();

const collisions = [];
for (const cand of local) {
  const hits = live.filter((row) => row.sha256 === cand.sha256);
  if (hits.length) collisions.push({ candidate: cand.id, hits: hits.map((h) => h.slug) });
}

const out = { local, related: related.rows.map((r) => ({ slug: r.slug, name: r.name, image_url: r.image_url })), live, collisions };
writeFileSync("output/batch8-hash-check.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({ collisions, related: out.related }, null, 2));
