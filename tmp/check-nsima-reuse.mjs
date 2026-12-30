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

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const rows = await c.query(
  `SELECT slug, name, country, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
     AND (
       slug IN ('nsima-malawi','nsima-ndiwo-malawi','likhobe-lesotho','umngqusho-south-africa','stampmielies-met-vleis-south-africa')
       OR name ILIKE ANY(ARRAY['%nsima%','%nshima%','%umngqusho%','%samp%','%likhobe%'])
       OR image_url ILIKE '%Nsima%'
       OR image_url ILIKE '%nshima%'
       OR image_url ILIKE '%Umngqusho%'
     )
   ORDER BY slug`
);
await c.end();

const localFiles = [
  "tmp/repair-candidates/Nsima_plate.jpg",
  "tmp/repair-candidates/Nsima_on_plate.jpg",
  "tmp/repair-candidates/Cooked_Nsima.jpg",
  "tmp/repair-candidates/Nsima_relishes.jpg",
  "tmp/repair-candidates/Nsima_chambo.jpg",
  "tmp/repair-candidates/Umngqusho.jpg",
];
const local = localFiles.map((file) => {
  const buf = readFileSync(file);
  return { file, bytes: buf.length, sha: sha(buf) };
});

const remote = [];
for (const row of rows.rows) {
  try {
    const res = await fetch(row.image_url);
    if (!res.ok) {
      remote.push({ ...row, http: res.status });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    remote.push({ slug: row.slug, name: row.name, country: row.country, image_url: row.image_url, bytes: buf.length, sha: sha(buf), http: res.status });
  } catch (e) {
    remote.push({ slug: row.slug, error: String(e), image_url: row.image_url });
  }
}
const collisions = [];
for (const cand of local) {
  for (const rem of remote) {
    if (rem.sha && rem.sha === cand.sha) collisions.push({ file: cand.file, slug: rem.slug });
  }
}
const out = { recipes: rows.rows, local, remote, collisions };
writeFileSync("output/nsima-reuse-check.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({ recipes: rows.rows, collisions, remote: remote.map((r) => ({ slug: r.slug, sha: r.sha?.slice(0, 12), http: r.http, url: r.image_url })) }, null, 2));
