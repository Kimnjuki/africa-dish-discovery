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
function sha(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

const files = [
  "tmp/repair-candidates/Nsima_plate.jpg",
  "tmp/repair-candidates/Cooked_Nsima.jpg",
  "tmp/repair-candidates/Nsima_relishes.jpg",
  "tmp/repair-candidates/Nsima_chambo.jpg",
  "tmp/repair-candidates/Making_thobwa.jpg",
  "tmp/repair-candidates/Cup_of_thobwa.jpg",
  "tmp/repair-candidates/Umngqusho.jpg",
];

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const rows = await c.query(
  `SELECT slug, image_url FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug IN ('nsima-malawi','nsima-ndiwo-malawi','nshima-zambia','thobwa-malawi','samp-and-beans-zambia','umngqusho-samp-beans-south-africa','nshima-kapenta-zambia-zimbabwe','nshima-ne-ndiwo-zambia')
       OR image_url ILIKE '%thobwa%'
       OR image_url ILIKE '%Nsima%'
       OR image_url ILIKE '%Umngqusho%'
     )`
);
await c.end();

const local = files.map((file) => {
  const buf = readFileSync(file);
  return { file, bytes: buf.length, sha: sha(buf) };
});
const remote = [];
for (const row of rows.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) {
      remote.push({ slug: row.slug, http: res.status });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    remote.push({ slug: row.slug, sha: sha(buf), bytes: buf.length, http: res.status });
  } catch (e) {
    remote.push({ slug: row.slug, error: String(e) });
  }
}
const collisions = [];
for (const cand of local) {
  for (const rem of remote) {
    if (rem.sha && rem.sha === cand.sha) collisions.push({ file: cand.file, slug: rem.slug });
  }
}
writeFileSync("output/batch7-hash-check.json", JSON.stringify({ local, remote, collisions }, null, 2));
console.log(JSON.stringify({ collisions, local, remote }, null, 2));
