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
  ["hertzoggie-south-africa", "tmp/repair-candidates/Hertzoggies.jpg"],
  ["ravitoto-mitsivalana-madagascar", "tmp/repair-candidates/Ravitoto.jpg"],
  ["sosaties-south-africa", "tmp/repair-candidates/Sosaties_braai.jpg"],
  ["mahindi-choma-kenya", "tmp/repair-candidates/Grilled_mealie_cobs.jpg"],
  ["kapenta-nemuriwo-zimbabwe", "tmp/repair-candidates/Kapenta.jpg"],
  ["bouyon-bred-seychelles", "tmp/repair-candidates/Spinach_soup.jpg"],
  ["koliko-c-te-d-ivoire", "tmp/repair-candidates/Fried_yam.jpg"],
];

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const local = candidates.map(([slug, file]) => {
  const buf = readFileSync(file);
  return {
    slug,
    file,
    bytes: buf.length,
    jpeg: buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
    sha256: sha(buf),
  };
});

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const related = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug ILIKE '%hertzog%' OR slug ILIKE '%ravitoto%' OR slug ILIKE '%sosatie%'
       OR slug ILIKE '%mahindi%' OR slug ILIKE '%choma%' OR slug ILIKE '%mealie%'
       OR slug ILIKE '%maize%' OR slug ILIKE '%kapenta%' OR slug ILIKE '%muriwo%'
       OR slug ILIKE '%bred%' OR slug ILIKE '%spinach%' OR slug ILIKE '%greens%'
       OR slug ILIKE '%koliko%' OR slug ILIKE '%yam%' OR slug ILIKE '%dundu%'
       OR name ILIKE '%hertzog%' OR name ILIKE '%ravitoto%' OR name ILIKE '%sosatie%'
       OR name ILIKE '%mahindi%' OR name ILIKE '%kapenta%' OR name ILIKE '%yam%'
     )
   ORDER BY slug`
);
const liveHashes = new Map();
const live = [];
for (const row of related.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) {
      live.push({ slug: row.slug, http: res.status });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const digest = sha(buf);
    liveHashes.set(digest, row.slug);
    live.push({ slug: row.slug, sha256: digest, bytes: buf.length });
  } catch (e) {
    live.push({ slug: row.slug, error: String(e).slice(0, 120) });
  }
}
await c.end();

const collisions = local
  .map((cand) => ({ ...cand, usedBy: liveHashes.get(cand.sha256) || null }))
  .filter((cand) => cand.usedBy);

const out = { local, relatedCount: related.rows.length, collisions, live };
writeFileSync("output/batch8-apply-hash-check.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({ local: local.map(({ slug, bytes, jpeg, sha256 }) => ({ slug, bytes, jpeg, sha256 })), collisions }, null, 2));
